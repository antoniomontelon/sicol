/* Manda cotizaciones en PDF por el WhatsApp de la empresa (Telnyx).
   La página no puede guardar la clave de Telnyx; por eso existe este servidor.
   Quién puede mandar lo deciden las reglas de Firestore: la cotización se lee con la sesión de quien la manda. */
import { DurableObject } from 'cloudflare:workers';

const MAX_PDF = 1900000; /* una cotización pesa unos 50 KB */
const HORAS = 24; /* cuánto vive el enlace del PDF, que solo usa Telnyx para recogerlo */
const FALLO = ['sending_failed', 'delivery_failed', 'expired'];

class Aviso extends Error { constructor(status, msg) { super(msg); this.status = status } }

export class Caja extends DurableObject {
  async guardar(pdf, nombre) {
    await this.ctx.storage.put({ pdf, nombre });
    await this.ctx.storage.setAlarm(Date.now() + HORAS * 3600000);
  }
  async leer() { const pdf = await this.ctx.storage.get('pdf'); return pdf ? { pdf, nombre: await this.ctx.storage.get('nombre') } : null }
  /* cuenta los envíos del día; false si ya se llegó al tope */
  async contar(tope) {
    const n = (await this.ctx.storage.get('n')) || 0;
    if (n >= tope) return false;
    await this.ctx.storage.put('n', n + 1);
    await this.ctx.storage.setAlarm(Date.now() + 48 * 3600000);
    return true;
  }
  async alarm() { await this.ctx.storage.deleteAll() }
}

const caja = (env, nombre) => env.CAJA.get(env.CAJA.idFromName(nombre));
const hoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date());

/* Firestore contesta solo si la sesión es válida y las reglas le dejan ver cotizaciones (Oficina y general) */
async function cotizacion(req, env, id) {
  const auth = req.headers.get('Authorization') || '';
  if (!/^Bearer \S+$/.test(auth)) throw new Aviso(401, 'Vuelve a entrar a SICOL e intenta otra vez.');
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(id || '')) throw new Aviso(400, 'Falta la cotización.');
  const base = env.FIRESTORE_URL || 'https://firestore.googleapis.com';
  const r = await fetch(`${base}/v1/projects/${env.PROYECTO}/databases/(default)/documents/cots/${id}`, { headers: { Authorization: auth } });
  if (r.status === 401) throw new Aviso(401, 'Vuelve a entrar a SICOL e intenta otra vez.');
  if (r.status === 403) throw new Aviso(403, 'Tu cuenta no puede mandar cotizaciones.');
  if (r.status === 404) throw new Aviso(404, 'La cotización todavía no llega al servidor. Revisa tu conexión e intenta otra vez.');
  if (!r.ok) throw new Aviso(502, 'No se pudo leer la cotización. Intenta en un momento.');
  const f = (await r.json()).fields || {};
  const s = k => f[k]?.stringValue || '';
  return { cliente: s('cliente'), telefono: s('telefono'), folio: s('folio'), general: f.general?.booleanValue === true };
}

/* México se escribe 52 + 10 dígitos; el 1 que se usaba antes para celulares ya no va */
export function telMx(t) {
  let d = String(t || '').replace(/\D/g, '');
  if (d.length === 13 && d.startsWith('521')) d = '52' + d.slice(3);
  if (d.length === 10) d = '52' + d;
  return d.length >= 11 && d.length <= 15 ? '+' + d : '';
}

const telnyx = (env, ruta, init = {}) => fetch((env.TELNYX_URL || 'https://api.telnyx.com') + '/v2' + ruta,
  { ...init, headers: { Authorization: 'Bearer ' + env.TELNYX_API_KEY, 'Content-Type': 'application/json' } });

async function enviar(req, env, url) {
  if (!env.TELNYX_API_KEY || !env.NUMERO) throw new Aviso(503, 'El WhatsApp de la empresa todavía no está vinculado.');
  const q = await cotizacion(req, env, url.searchParams.get('cot'));
  const para = q.general ? '' : telMx(q.telefono);
  if (!para) throw new Aviso(400, 'La cotización no tiene un teléfono válido.');
  if (+req.headers.get('Content-Length') > MAX_PDF) throw new Aviso(413, 'El PDF es demasiado grande.');
  const pdf = await req.arrayBuffer();
  if (pdf.byteLength > MAX_PDF) throw new Aviso(413, 'El PDF es demasiado grande.');
  if (new TextDecoder().decode(pdf.slice(0, 5)) !== '%PDF-') throw new Aviso(400, 'El archivo no es un PDF.');
  if (!await caja(env, 'tope-' + hoy()).contar(+env.TOPE_DIARIO || 100)) throw new Aviso(429, 'Se llegó al tope de envíos de hoy.');

  const folio = q.folio.replace(/[^A-Za-z0-9-]/g, '') || 'SICOL';
  const nombre = `Cotizacion-${folio}.pdf`;
  const llave = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');
  await caja(env, 'pdf-' + llave).guardar(pdf, nombre);

  const texto = s => ({ type: 'text', text: s.replace(/\s+/g, ' ').trim().slice(0, 60) });
  const r = await telnyx(env, '/messages/whatsapp', {
    method: 'POST', body: JSON.stringify({
      from: telMx(env.NUMERO), to: para,
      whatsapp_message: {
        type: 'template', template: {
          name: env.PLANTILLA, language: { policy: 'deterministic', code: env.IDIOMA },
          components: [
            { type: 'header', parameters: [{ type: 'document', document: { link: `${url.origin}/pdf/${llave}`, filename: nombre } }] },
            { type: 'body', parameters: [texto(q.cliente.trim().split(/\s+/)[0] || 'cliente'), texto(folio)] }
          ]
        }
      }
    })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.data?.id) { console.error('telnyx', r.status, JSON.stringify(j.errors || j).slice(0, 600)); throw new Aviso(502, 'WhatsApp no aceptó el mensaje. No se mandó la cotización.') }
  return { id: j.data.id, para };
}

/* "aceptado" no es "entregado": la app pregunta después cómo le fue */
async function estado(req, env, url) {
  const q = await cotizacion(req, env, url.searchParams.get('cot'));
  const id = url.searchParams.get('msg') || '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Aviso(400, 'Falta el mensaje.');
  const r = await telnyx(env, '/messages/' + id);
  if (!r.ok) throw new Aviso(502, 'No se pudo consultar el envío.');
  const to = (await r.json()).data?.to?.[0] || {};
  if (telMx(to.phone_number) !== telMx(q.telefono)) throw new Aviso(404, 'Ese mensaje no es de esta cotización.');
  return { estado: FALLO.includes(to.status) ? 'fallo' : ['delivered', 'read'].includes(to.status) ? 'entregado' : 'en camino' };
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/pdf\/([0-9a-f]{64})$/);
    if (m && (req.method === 'GET' || req.method === 'HEAD')) {
      const a = await caja(env, 'pdf-' + m[1]).leer();
      if (!a) return new Response('No encontrado', { status: 404 });
      return new Response(req.method === 'HEAD' ? null : a.pdf, { headers: { 'Content-Type': 'application/pdf', 'Content-Length': String(a.pdf.byteLength), 'Content-Disposition': `inline; filename="${a.nombre}"`, 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' } });
    }
    const origen = req.headers.get('Origin') || '';
    const permitido = env.ORIGENES.split(',').includes(origen);
    const cors = { Vary: 'Origin', ...(permitido ? { 'Access-Control-Allow-Origin': origen, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Max-Age': '86400' } : {}) };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const json = (o, status = 200) => Response.json(o, { status, headers: { ...cors, 'Cache-Control': 'no-store' } });
    try {
      if (!permitido) throw new Aviso(403, 'Origen no permitido.');
      if (req.method === 'POST' && url.pathname === '/enviar') return json(await enviar(req, env, url));
      if (req.method === 'GET' && url.pathname === '/estado') return json(await estado(req, env, url));
      throw new Aviso(404, 'No existe.');
    } catch (e) {
      if (e instanceof Aviso) return json({ error: e.message }, e.status);
      console.error(e); return json({ error: 'Falló el servidor de WhatsApp. Intenta en un momento.' }, 500);
    }
  }
};
