import {firebaseConfig,ADMINS,DOMINIO} from './config.js';
import {initializeApp} from './vendor/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,sendPasswordResetEmail,updateProfile,sendEmailVerification,reload} from './vendor/firebase-auth.js';
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,collection,doc,setDoc,deleteDoc,getDoc,getDocFromServer,onSnapshot,query,orderBy,limit,where,writeBatch,serverTimestamp,terminate,clearIndexedDbPersistence,connectFirestoreEmulator,getDocsFromServer,documentId,startAfter} from './vendor/firebase-firestore.js';
import {connectAuthEmulator} from './vendor/firebase-auth.js';
import {cargarPdf,pdfCotizacion,pdfOrden} from './pdf.js';
{
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DIAS=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const MESL=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const HORAS=[8,9,10,11,12,13,14,15,16,17,18],LUNCH=14;
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const ym=d=>ymd(d).slice(0,7);
const parse=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const monday=d=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-((x.getDay()+6)%7));return x};
const fmtD=s=>{if(!s)return'';const d=parse(s);return DIAS[d.getDay()]+' '+d.getDate()+' '+MES[d.getMonth()]};
const fmtS=s=>{if(!s)return'—';const d=parse(s);return d.getDate()+' '+MES[d.getMonth()]+' '+String(d.getFullYear()).slice(2)};
const money=n=>(n===''||n==null||isNaN(n))?'—':'$'+Number(n).toLocaleString('es-MX',{minimumFractionDigits:Math.round(n*100)%100?2:0,maximumFractionDigits:2});
const money2=n=>'$'+Number(n||0).toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2});
const ago=t=>{const s=(Date.now()-t)/1000;if(s<60)return'hace un momento';if(s<3600)return'hace '+Math.floor(s/60)+' min';if(s<86400)return'hace '+Math.floor(s/3600)+' h';const d=new Date(t);return d.getDate()+' '+MES[d.getMonth()]+' '+d.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})};
const r2=n=>Math.round((+n||0)*100)/100;
const daysBetween=(a,b)=>Math.round((parse(b)-parse(a))/86400000);
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
/* fijo = aviso de bloqueo: no lo tapa el "Guardado" que venga enseguida */
function toast(m,fijo){if(toast.f&&!fijo)return;if(fijo){toast.f=1;setTimeout(()=>toast.f=0,300)}const t=$('toast');t.textContent=m;t.style.display='block';
  /* popover: así sale encima de las ventanas abiertas y no tapado por ellas */
  t.classList.toggle('arr',!!document.querySelector('dialog[open]'));try{t.popover='manual';if(t.matches(':popover-open'))t.hidePopover();t.showPopover()}catch{}
  clearTimeout(toast.t);toast.t=setTimeout(()=>{t.style.display='none';try{t.hidePopover()}catch{}},4500)}
/* "hoy" se renueva solo: si la página se queda abierta de un día para otro, las cuentas de días y las fechas nuevas siguen bien */
let TODAY=ymd(new Date());
const dias=n=>n<0?(n===-1?'falta 1 día':'faltan '+-n+' días'):n===1?'1 día':n+' días';
const diasDe=f=>Math.max(0,daysBetween(f,TODAY));

/* ---------- usuarios, roles, sucursales ---------- */
const USERS={};
const SUCS=['Colima','Manzanillo'];
const TABS=[['agenda','Agenda','all'],['finanzas','Ingresos / egresos','tec'],['cotizador','Cotizador','admin'],['ventas','Ventas','admin'],['stock','Stock','all'],['deudores','Deudores','admin'],['cfe','Trámites CFE','admin'],['mant','Mantenimiento','admin'],['productos','Productos','admin']];
let me=null;
let suc=store.get('sic-suc','');
const isAdmin=()=>['admin','general'].includes(USERS[me]?.r);
const isGen=()=>USERS[me]?.r==='general';
const ROLN={general:'Administrador general',admin:'Oficina',operativo:'Técnico'};
const isTec=()=>!isAdmin();
/* el técnico solo ve citas de una semana atrás a dos semanas adelante */
const TWIN=[7,14];const fms=f=>new Date(f+'T12:00:00').getTime();
const team=()=>Object.entries(USERS).filter(([,u])=>u.aprobado&&u.r!=='operativo');
const nm=id=>id==='excel'?'Desarrollador Antonio M':USERS[id]?.n||'Alguien del equipo';
const sucOk=r=>!suc||(r.suc||'Colima')===suc;
const newSuc=()=>suc||'Colima';

/* ---------- datos de ejemplo ---------- */
function sample(){
  const t=Date.now(),w0=monday(new Date()),d=n=>{const x=new Date(w0);x.setDate(x.getDate()+n);return ymd(x)};
  const dm=(m,day)=>{const x=new Date();x.setDate(1);x.setMonth(x.getMonth()-m);x.setDate(Math.min(day,28));const r=ymd(x);return r>TODAY?TODAY:r};
  const D={citas:{},movs:{},prods:{},cots:{},stock:{},cfe:{},hist:{}};
  const P=[
   ['p1','Inversores','INVERSOR CENTRAL MARCA GROWATT 8 KW SERIE MIN TL-X CON WIFI CON 5 AÑOS DE GARANTIA',17540,'pieza',0],
   ['p2','Inversores','INVERSOR GROWATT 5 KW CON WIFI, 5 AÑOS DE GARANTIA',13900,'pieza',0],
   ['p3','Inversores','INVERSOR GROWATT 3.6 KW CON WIFI, 5 AÑOS DE GARANTIA',11200,'pieza',0],
   ['p4','Inversores','MICROINVERSOR GROWATT PARA 4 PANELES',9800,'pieza',0],
   ['p5','Paneles','PANEL SOLAR 650 WATTS BIFACIAL MONOCRISTALINO MARCA TONGWEI CON GARANTIA DE 25 AÑOS',4100,'panel',1],
   ['p6','Estructura','KIT DE ESTRUCTURA PARA PANEL SOLAR EN ALUMINIO ANODIZADO CON TORNILLERIA EN ACERO INOXIDABLE PARA 16 PANELES CON 25 AÑOS DE GARANTIA',14998,'kit',16],
   ['p7','Material eléctrico','KIT DE MATERIAL ELECTRICO PARA 16 PANELES (CABLE FOTOVOLTAICO, CABLE DE ALIMENTACION, TUBERIA GALVANIZADA Y PROTECCIONES AC Y DC)',13366,'kit',16],
   ['p8','Mano de obra','MANO DE OBRA DE INSTALACION DE SISTEMA FOTOVOLTAICO CON 1 AÑO DE GARANTIA',1000,'panel',1],
   ['p9','Adicionales','BOXING CON PASTILLAS AC/DC',2800,'pieza',0],
   ['p10','Adicionales','BASE MEDIDORA CON BAQUETAS',1450,'pieza',0],
   ['p11','Adicionales','TRÁMITE ANTE CFE (INCLUIDO)',0,'pieza',0]];
  for(const[id,cat,nombre,precio,unidad,mult]of P)D.prods[id]={cat,nombre,precio,unidad,mult};
  const C=[
   ['c1',0,'09:00','F-0001','Laura Méndez Torres','312 555 0101','Av. Las Palmas #120, Col. Centro','Instalación de 6 paneles con inversor 3.6 kW',38000,19000,'','Josue / Sergio','Terminado','u-sergio',5,'Instalación','Colima'],
   ['c2',0,'12:00','F-0002','Ricardo Ochoa','314 555 0102','Calle Roble #45, Fracc. Las Flores','Levantamiento para 10 paneles','', '','','Ferchi','Pendiente','u-antonio',300,'Levantamiento','Manzanillo'],
   ['c3',1,'09:00','F-0003','Familia Robles Cárdenas','312 555 0103','Paseo del Mar #8','Instalación de 8 paneles con inversor 5 kW',65000,30000,'','Josue / Sergio / Ferchi','En proceso','u-josue',40,'Instalación','Colima'],
   ['c4',1,'16:00','F-0004','Ferretería El Clavo','312 555 0104','Blvd. Camino Real #900','Levantamiento para 20 paneles','','','','Sergio','Pendiente','u-karla',600,'Levantamiento','Colima'],
   ['c5',2,'10:00','F-0005','Martha Gutiérrez','341 555 0105','Calle Cedro #33, Col. Jardines','Instalación de 4 paneles con microinversor',38000,20000,'','Josue / Ferchi','Pendiente','u-antonio',1200,'Instalación','Colima'],
   ['c6',3,'09:00','F-0006','Jorge Villaseñor','312 555 0106','Priv. Los Pinos #7','Ampliación: 4 paneles adicionales',24500,10000,'','Sergio / Ferchi','Pendiente','u-ferchi',90,'Instalación','Manzanillo'],
   ['c7',4,'11:00','F-0007','Clínica Dental Sonrisa','314 555 0107','Av. Tecnológico #210','Instalación de 16 paneles con inversor 8 kW',98000,50000,'','Josue / Sergio / Ferchi','Pendiente','u-karla',2000,'Instalación','Colima'],
   ['c8',5,'10:00','F-0008','Ana Paula Ríos','312 555 0108','Calle Sauce #15, Villa de Álvarez','Mantenimiento de inversor',1800,'','','Josue','Pendiente','u-josue',20,'Mantenimiento','Colima']];
  for(const[id,dd,hora,folio,cliente,telefono,domicilio,servicio,costo,anticipo,finiquito,tecnicos,estado,by,mins,tipo,s]of C){
    const at=t-mins*60000;
    D.citas[id]={fecha:d(dd),hora,folio,cliente,telefono,domicilio,servicio,costo,anticipo,finiquito,tecnicos,estado,tipo,suc:s,notas:'',ev:[],createdBy:'u-antonio',createdAt:at-86400000,updatedBy:by,updatedAt:at};
    D.hist['h0'+id]={mod:'agenda',ref:id,label:cliente,by:'u-antonio',at:at-86400000,accion:'crear',cambios:[]};
  }
  D.hist.hm1={mod:'agenda',ref:'c1',label:'Laura Méndez Torres',by:'u-sergio',at:t-5*60000,accion:'editar',cambios:[{campo:'Estado',antes:'En proceso',despues:'Terminado'}]};
  D.hist.hm2={mod:'agenda',ref:'c3',label:'Familia Robles Cárdenas',by:'u-josue',at:t-40*60000,accion:'mover',cambios:[{campo:'Hora',antes:'11:00',despues:'09:00'}]};
  D.hist.hm3={mod:'agenda',ref:'c6',label:'Jorge Villaseñor',by:'u-ferchi',at:t-90*60000,accion:'editar',cambios:[{campo:'Anticipo',antes:'',despues:'$10,000'}]};
  // ventas (cotizaciones) 6 meses
  const nombres=['Laura Méndez Torres','Familia Robles Cárdenas','Martha Gutiérrez','Jorge Villaseñor','Clínica Dental Sonrisa','Héctor Lara','Sofía Navarro','Taller Hermanos Cruz','Rosa Elena Pinto','Miguel Ángel Ruiz','Escuela Primaria Morelos','Patricia Solís','Iván Castañeda','Abarrotes Doña Mary','Raúl Contreras','Teresa Aguilar','Gimnasio Fuerza','Daniela Fuentes'];
  let k=0,mi=0;const vend=['u-antonio','u-karla','u-karla','u-antonio','u-karla'];
  const pk=[[6,'p3'],[8,'p2'],[4,'p4'],[10,'p2'],[16,'p1'],[12,'p1'],[8,'p3']];
  for(let m=5;m>=0;m--){const n=m===0?7:3+((m*7)%4);for(let i=0;i<n;i++){const[np,inv]=pk[(k+m)%pk.length];const cl=nombres[k%nombres.length];
    const items=czItemsFor(D.prods,np,inv);const total=items.reduce((s,x)=>s+x.precio*x.cant,0);
    const estado=m===0&&i>=3?(i===6?'Perdida':'Enviada'):'Cerrada';const f=dm(m,3+i*5);
    D.cots['q'+k]={folio:'COT-'+String(k+1).padStart(4,'0'),fecha:f,cliente:cl,telefono:'312 555 0'+(200+k),direccion:'Colima, Col.',general:false,vendedor:vend[(k+i)%vend.length],paneles:np,items,total,estado,cerradaEn:estado==='Cerrada'?f:'',suc:k%4===3?'Manzanillo':'Colima',by:'u-antonio',at:t-m*2592000000};
    k++}}
  // ingresos/egresos
  const met=['Efectivo','Transferencia','Tarjeta'];let j=0;
  for(const[id,q]of Object.entries(D.cots)){if(q.estado!=='Cerrada')continue;const half=Math.round(q.total/2);
    D.movs['m'+j++]={tipo:'ingreso',ref:id,fecha:q.fecha,concepto:'Anticipo 50% '+q.folio,cliente:q.cliente,monto:half,metodo:met[mi++%3],finiquitado:false,suc:q.suc,by:q.vendedor,at:t};
    const pagado=parse(q.fecha)<new Date(Date.now()-75*86400000)||mi%4===0;
    if(pagado)D.movs['m'+j++]={tipo:'ingreso',fecha:ymd(new Date(parse(q.fecha).getTime()+12*86400000)<new Date()?new Date(parse(q.fecha).getTime()+12*86400000):new Date()),concepto:'Finiquito '+q.folio,ref:id,cliente:q.cliente,monto:q.total-half,metodo:met[mi++%3],finiquitado:true,suc:q.suc,by:'u-antonio',at:t};
  }
  const prov=[['Distribuidora Solar de Occidente','Compra de paneles',.42],['Eléctrica del Pacífico','Material eléctrico',.08],['Aluminios Colima','Estructuras',.07],['Gasolinera Los Pinos','Combustible camionetas',.02],['Nómina','Pago de nómina técnicos',.12]];
  for(let m=5;m>=0;m--){const ing=Object.values(D.movs).filter(x=>x.tipo==='ingreso'&&x.fecha.slice(0,7)===dm(m,1).slice(0,7)).reduce((s,x)=>s+x.monto,0)||120000;
    prov.forEach(([p,c,f],i)=>{D.movs['m'+j++]={tipo:'egreso',fecha:dm(m,4+i*5),concepto:c,proveedor:p,monto:Math.round(ing*f*(0.9+((m+i)%3)*0.1)),metodo:met[(i+m)%3],ev:[],suc:i===3&&m%2?'Manzanillo':'Colima',by:'u-antonio',at:t}})}
  // stock
  const S=[['p5','entrada',120,dm(1,6),'Distribuidora Solar de Occidente'],['p5','salida',32,dm(1,20),'Sergio'],['p5','salida',16,dm(0,8),'Josué'],['p1','entrada',6,dm(1,6),'Distribuidora Solar de Occidente'],['p1','salida',2,dm(0,8),'Josué'],['p3','entrada',5,dm(1,10),'Distribuidora Solar de Occidente'],['p3','salida',3,dm(0,12),'Ferchi'],['p6','entrada',8,dm(1,10),'Aluminios Colima'],['p6','salida',2,dm(0,8),'Josué'],['p9','entrada',10,dm(2,2),'Eléctrica del Pacífico'],['p9','salida',4,dm(0,14),'Sergio'],['p10','entrada',6,dm(2,2),'Eléctrica del Pacífico']];
  S.forEach(([p,tipo,cant,fecha,per],i)=>D.stock['s'+i]={prod:p,tipo,cant,fecha,persona:per,notas:'',suc:i%5===4?'Manzanillo':'Colima',by:'u-antonio',at:t});
  // CFE (nombres ficticios; estructura igual al Excel)
  const F=[['Junta Vecinal Las Palmas','Colima','18 PS + INV. 15KW (GROWATT)','Realizada con inversor','Cambio de pastillas DC','Pendiente liberación UVI - cita CFE','Pendiente de trámite',dm(2,10)],
   ['Escuela Rural El Mirador','Cuauhtémoc','4 PS + microinversor Growatt','Realizada con microinversor','Falta pastilla AC y etiquetado','Pendiente UVI - cita CFE','Pendiente de trámite',dm(2,20)],
   ['Víctor Salinas','Colima','14 PS + INV. 8KW (GROWATT)','Instalación con inversor','','','Encendido',dm(3,5)],
   ['Iliana Vázquez','Colima','10 PS + INV. 5KW (HYXIPOWER)','Instalación completa','','','Finalizado',dm(4,8)],
   ['Sonia Ramírez','Manzanillo','8 PS + INV. 3.6KW (HYXIPOWER)','Instalación completa','','','Encendido',dm(3,15)],
   ['Norma Medina','Tecomán','12 PS + INV. 6KW (GROWATT)','Instalación completa','Lista para encender','Se rechazó, volver a solicitar cita CFE Tecomán','Pendiente de encender',dm(1,12)],
   ['Julio Mares','Nogueras','6 PS + INV. 3.3KW','Con boxing, sin inversor','Falta inversor para encender','Se entregó documentación, folio SI-000123','Pendiente de encender',dm(1,18)],
   ['Adrián de la Peña','Manzanillo','10 PS + INV. 5KW (HYXIPOWER)','Instalación completa','Lista para encender','Cita 25 nov 11:15, folio C009','Encendido',dm(1,5)],
   ['José Luis Bejar','Colima','8 PS + INV. 3.6KW (GROWATT)','Instalación completa','Lista para encender','Documentación entregada, folio SI-000456','Pendiente de encender',dm(0,3)],
   ['Héctor Eng','Manzanillo','6 PS + INV. 3.3KW (GROWATT)','Instalación completa','Falta cablear alimentación al centro de carga','Medidor bidireccional','Pendiente de encender',dm(0,6)],
   ['Bertha Alcaraz','Tecomán','8 PS + INV. 3.6KW (HYXIPOWER)','Instalación completa','Faltan baquetas negras en base medidora','Solicitada cita CFE Tecomán','Pendiente de trámite',dm(0,9)],
   ['Claudia Benavides','Manzanillo','6 PS + INV. 3.3KW (GROWATT)','Instalación completa','Falta un hilo de corriente alterna','','Pendiente de trámite',dm(0,11)],
   ['Raúl Campa','Manzanillo','8 PS + INV. 3.6KW','Instalación completa','','Cita 30 dic 11:45, folio C010','Pendiente de encender',dm(0,2)],
   ['Alma Mendívil','Melaque, Jal.','12 PS + INV. 6KW (GROWATT)','Instalación completa','','','Finalizado',dm(3,22)],
   ['Enrique Ordaz','Colima','4 PS + micro (GROWATT)','Instalación completa','','','Finalizado',dm(4,15)],
   ['Irma Plascencia R.','Colima','18 PS + INV. 10KW (GROWATT)','Instalación completa','Faltan 2 m de cable','Entrega 7 dic','Pendiente de trámite',dm(0,1)]];
  F.forEach(([cliente,ubic,proyecto,inst,pend,etapa,estatus,fi],i)=>D.cfe['f'+i]={cliente,ubic,proyecto,inst,pend,etapa,estatus,fechaInst:fi,fechaEnc:estatus==='Encendido'||estatus==='Finalizado'?ymd(new Date(parse(fi).getTime()+(25+i*3)*86400000)):'',suc:/Manzanillo|Melaque/.test(ubic)?'Manzanillo':'Colima',by:'u-antonio',at:t});
  return D;
}
function czItemsFor(prods,n,inv){
  const out=[];for(const[id,p]of Object.entries(prods)){let cant=0;if(id===inv)cant=n<=8?1:Math.ceil(n/16);else if(p.unidad==='panel')cant=n*(p.mult||1);else if(p.unidad==='kit')cant=Math.ceil(n/(p.mult||16));if(cant)out.push({id,nombre:p.nombre,precio:p.precio,cant})}
  return out;
}

/* ---------- datos en Firebase ---------- */
const COLS=['citas','movs','prods','cots','stock','cfe','equipos','hist'];
let DB=Object.fromEntries(COLS.map(c=>[c,{}]));
const app=initializeApp(firebaseConfig);
const auth=getAuth(app);
const fs=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})});
if(location.hostname==='localhost'&&/emu/.test(location.search)){connectFirestoreEmulator(fs,'127.0.0.1',8085);connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true})}
let rT=0;function persist(){clearTimeout(rT);rT=setTimeout(renderAll,30)}
const clean=o=>JSON.parse(JSON.stringify(o,(k,v)=>k==='src'?undefined:v));
const denied=(col,what)=>{toast('El sistema bloqueó este cambio: no tienes permiso. Se avisó al administrador.');alerta('bloqueado',`${nm(me)} intentó ${what||'cambiar algo'} en ${MODN[col]||col} y el sistema lo bloqueó.`,'',col)};
function wr(col,id,data){setDoc(doc(fs,col,id),clean(data)).catch(e=>{console.error(e);if(e.code==='permission-denied')denied(col);else toast('No se pudo guardar: '+e.message)})}
/* V2 = ya están publicadas las reglas nuevas de Firebase (montos aparte). Mientras no, la app trabaja como antes. */
let V2=store.get('sic-v2',false);
const AMT=['costo','anticipo','finiquito'];
const R0={},M={};let mOk=false; /* R0 = cita tal como está guardada; M = montos (solo oficina y general) */
async function probeV2(){try{await Promise.race([getDocFromServer(doc(fs,'sistema','reglas')),new Promise((_,n)=>setTimeout(()=>n(new Error('sin red')),5000))]);V2=true}catch(e){if(e.code==='permission-denied')V2=false}store.set('sic-v2',V2);return V2}
const conMontos=(id,c)=>{const o={...c};if(V2&&M[id])for(const k of AMT)o[k]=M[id][k]??'';return o};
/* guarda el registro con su renglón de historial (y su alerta, si lleva) en una sola operación */
function wrH(col,id,rec,h,alr,re,auto){const hid=uid();rec.hid=hid;delete rec.aid;h.at=rec.updatedAt;const r=clean(rec);delete r.srvAt;const b=writeBatch(fs);const sello={srvAt:serverTimestamp()};
  if(alr){r.aid=alr.id;b.set(doc(fs,'alertas',alr.id),clean(alr.data))}
  if(col==='citas'&&V2&&isAdmin()&&mOk){const m={};for(const k of AMT){m[k]=r[k]??'';r[k]=''}
    const old=M[id];if(old?AMT.some(k=>m[k]!==(old[k]??''))||old.fms!==r.fms:AMT.some(k=>m[k]!==''))b.set(doc(fs,'montos',id),{...m,fms:r.fms||0,updatedBy:r.updatedBy,updatedAt:r.updatedAt,hid,...(alr?{aid:alr.id}:{}),...sello})}
  b.set(doc(fs,col,id),{...r,...sello});b.set(doc(fs,col==='movs'?'histA':'hist',hid),{...clean(h),...sello});
  const p=b.commit().then(()=>true).catch(async e=>{
    /* si las reglas nuevas se acaban de publicar con la app abierta, se vuelve a cargar y se guarda otra vez */
    if(e.code==='permission-denied'&&col==='citas'&&!V2&&!re&&await probeV2()){listen();for(let i=0;i<50&&!mOk&&isAdmin();i++)await new Promise(r=>setTimeout(r,100));return wrH(col,id,rec,h,alr,true,auto).p}
    /* lo automático lo hacen a la vez las sesiones de oficina y del general: si otra ganó, no es un intento bloqueado */
    if(auto&&e.code==='permission-denied')return false;
    console.error(e);if(e.code==='permission-denied')denied(col,h.accion==='crear'?'registrar "'+h.label+'"':'modificar "'+h.label+'"');else toast('No se pudo guardar: '+e.message);return false});
  return{hid,p}}
/* alertas antirrobo */
const mkAlr=(tipo,txt,ref,col,extra,id)=>({id:id||uid(),data:{tipo,txt,ref:ref||'',col:col||'',by:me,at:Date.now(),visto:false,...(extra||{})}});
function alerta(...a){if(!me)return;const{id,data}=mkAlr(...a);setDoc(doc(fs,'alertas',id),clean(data)).catch(e=>console.error('alerta',e))}
/* candados: qué puede cambiar cada quien (las reglas del servidor hacen lo mismo) */
function lock(col,prev,rec){if(isGen())return'';
  if(col==='prods'&&!isAdmin())return'Solo Oficina y el administrador general cambian productos y precios.';
  if(prev&&col==='movs')return'Un ingreso o egreso ya guardado solo lo corrige el administrador general.';
  if(prev&&col==='stock')return'Un movimiento de stock ya guardado solo lo corrige el administrador general.';
  if(prev&&col==='cots'&&prev.estado==='Cerrada')return'Esta venta ya está cerrada. Solo el administrador general la puede cambiar.';
  if(col==='citas'&&!isAdmin()&&['costo','anticipo','finiquito'].some(k=>(rec[k]??'')!==(prev?.[k]??'')))return'Los montos de la cita solo los cambia un administrador.';
  return''}
function rm(col,id){deleteDoc(doc(fs,col,id)).catch(e=>toast('No se pudo borrar: '+(e.code==='permission-denied'?'no tienes permiso':e.message)))}
/* fotos: cada foto es su propio documento para no pasar el límite de 1 MB por cita */
const PH={},PHL={};
const phSrc=e=>e.src||PH[e.fid]||'';
function loadPh(arr,cb){const need=arr.filter(e=>e.fid&&!PH[e.fid]&&!PHL[e.fid]);if(!need.length)return;
  Promise.all(need.map(e=>{PHL[e.fid]=1;return getDoc(doc(fs,'fotos',e.fid)).then(d=>{if(d.exists())PH[e.fid]=d.data().src}).catch(()=>{})})).then(cb)}
async function newPhoto(file,max,meta,priv){const src=await shrink(file,max);const fid=uid();PH[fid]=src;/* no se espera a la red: sin señal queda en cola y sube antes que el registro que la usa. priv = ticket o factura */
  setDoc(doc(fs,'fotos',fid),{src,by:me,at:Date.now(),...(priv?{priv:true}:{})}).catch(e=>{console.error(e);toast('No se pudo subir la foto')});return{fid,...meta,at:Date.now(),by:me}}
const LABELS={equipos:{cliente:'Cliente',telefono:'Teléfono',domicilio:'Domicilio',equipo:'Equipo',descripcion:'Descripción',fechaInst:'Fecha de instalación',frecuencia:'Cada (meses)',ultimo:'Último servicio',proximo:'Próximo mantenimiento',avisado:'Último aviso'},citas:{equipo:'Equipo',detalle:'Detalle',fecha:'Fecha',hora:'Hora',tipo:'Tipo',folio:'Folio',estado:'Estado',cliente:'Cliente',telefono:'Teléfono',tecnicos:'Técnicos',domicilio:'Domicilio',servicio:'Servicio',costo:'Costo',anticipo:'Anticipo',finiquito:'Finiquito',notas:'Notas'},
  movs:{tipo:'Tipo',fecha:'Fecha',concepto:'Concepto',cliente:'Cliente',proveedor:'Proveedor',monto:'Monto',metodo:'Método de pago',finiquitado:'Finiquitado'},
  prods:{cat:'Categoría',nombre:'Nombre',precio:'Precio',unidad:'Unidad',mult:'Multiplicador'},
  stock:{prod:'Producto',tipo:'Tipo',cant:'Cantidad',fecha:'Fecha',persona:'Persona',folio:'Folio de la cita',notas:'Notas'},
  cfe:{cliente:'Cliente',ubic:'Ubicación',proyecto:'Proyecto',inst:'Instalación',fechaInst:'Fecha de instalación',pend:'Pendiente por hacer',etapa:'Etapa del trámite',estatus:'Estatus',fechaEnc:'Fecha de encendido'},
  cots:{folio:'Folio',fecha:'Fecha',cerradaEn:'Fecha de la venta',cliente:'Cliente',telefono:'Teléfono',direccion:'Dirección',paneles:'Paneles',total:'Total',estado:'Estado',vendedor:'Vendedor'}};
const MODN={hist:'hist',citas:'agenda',movs:'finanzas',prods:'productos',stock:'stock',cfe:'cfe',cots:'cotizador',equipos:'mantenimiento'};
const show=(k,v)=>v===true?'Sí':v===false?'No':k==='vendedor'?nm(v):k==='prod'?(DB.prods[v]?.nombre||v):/^(costo|anticipo|finiquito|monto|precio|total)$/.test(k)&&v!==''?money(v):/^(fecha|cerradaEn$|ultimo$)/.test(k)&&v?fmtD(v):String(v??'');
function diff(col,a,b){const out=[];for(const[k,l]of Object.entries(LABELS[col]||{})){const x=a?.[k]??'',y=b[k]??'';if(String(x)!==String(y))out.push({campo:l,antes:x===''?'':show(k,x),despues:show(k,y)})}return out}
/* lo que cambia pero no es un campo de texto (conceptos, servicios…): también cuenta como cambio y se guarda */
const OTR={sinBit:'Quitada de la bitácora',items:'Conceptos',servicios:'Servicios realizados'};
const fijar=v=>Array.isArray(v)?v.map(fijar):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,fijar(v[k])])):v??'';
const igualV=(k,a,b)=>{const n=v=>{v=fijar(clean(v??''));if(k==='items'&&Array.isArray(v))v.sort((x,y)=>String(x.id).localeCompare(String(y.id)));return JSON.stringify(v)};return n(a)===n(b)};
function put(col,id,data,label,accion,auto){
  const prev=id?DB[col][id]:null;const now=Date.now();
  if(id&&!prev&&accion!=='crear'){toast('No se guardó: otra persona borró ese registro.',true);return null}
  const rid=id||uid();
  const rec={...(prev||{}),...data,updatedBy:me,updatedAt:now};if(col==='citas'&&rec.fecha)rec.fms=fms(rec.fecha);
  if(!prev){rec.createdBy=me;rec.createdAt=now;rec.by=rec.by||me;rec.at=rec.at||now;rec.suc=rec.suc||newSuc()}
  if(col==='citas'&&V2&&isAdmin()&&!mOk){toast('Todavía se están cargando los datos. Intenta en unos segundos.');return prev?rid:null}
  const cambios=prev?diff(col,prev,rec):[];
  if(prev)for(const[k,l]of[['ev','Evidencias previas'],['fotos','Fotos de la visita']]){const a=(prev[k]||[]).length,b=(rec[k]||[]).length;if(a!==b)cambios.push({campo:l,antes:a+' fotos',despues:b+' fotos'})}
  if(prev)for(const k of Object.keys(data))if(k!=='ev'&&k!=='fotos'&&!(k in(LABELS[col]||{}))&&!igualV(k,prev[k],rec[k])){
    const n=v=>Array.isArray(v)?String(v.length):'';const a=n(prev[k]),b=n(rec[k]);cambios.push({campo:OTR[k]||'Otros datos',antes:a===b?'':a,despues:a===b?'actualizado':b})}
  if(prev&&!cambios.length){return rid}
  const lk=lock(col,prev,rec);if(lk){toast(lk,true);alerta('bloqueado',`${nm(me)} intentó ${prev?'modificar':'crear'} "${label||''}" en ${MODN[col]} y el sistema lo bloqueó.`+(cambios.length?' Quería cambiar: '+cambios.map(c=>c.campo+' de '+c.antes+' a '+c.despues).join('; ')+'.':''),rid,col);return prev?rid:null}
  /* bajar una cotización, cambiar de vendedor o mover montos ya puestos solo se puede con su alerta: el servidor la exige */
  let alr=null;
  if(prev&&!isGen()&&col==='citas'){const cm=cambios.filter(c=>/^(Costo|Anticipo|Finiquito)$/.test(c.campo)&&c.antes);
    if(cm.length)alr=mkAlr('dinero',`${nm(me)} cambió montos de la cita de ${rec.cliente}: `+cm.map(c=>c.campo+' de '+c.antes+' a '+(c.despues||'vacío')).join('; ')+'.',rid,col,{antes:AMT.map(k=>prev[k]??''),despues:AMT.map(k=>rec[k]??'')})}
  if(prev&&!isGen()&&col==='cots'){const baja=rec.total<prev.total,ven=rec.vendedor!==prev.vendedor;
    if(baja||ven)alr=mkAlr(baja?'descuento':'venta',`${nm(me)} cambió la cotización ${rec.folio||''} de ${rec.cliente}`+(rec.estado==='Cerrada'?' al registrar la venta':'')+'.',rid,col,{de:prev.total,a:rec.total,deV:prev.vendedor??'',aV:rec.vendedor??''})}
  if(!prev&&!isGen()&&col==='prods')alr=mkAlr('producto',`${nm(me)} dio de alta el producto "${rec.nombre}" en ${money2(rec.precio)}.`,rid,col,{precio:rec.precio});
  if(prev&&!isGen()&&col==='prods'&&rec.precio!==prev.precio)alr=mkAlr('precio',`${nm(me)} cambió el precio de "${rec.nombre}" de ${money2(prev.precio)} a ${money2(rec.precio)}.`,rid,col,{de:prev.precio,a:rec.precio});
  if(alr)alr.data.at=now;
  DB[col][rid]=rec;const h={mod:MODN[col],ref:rid,label:label||'',by:me,at:now,accion:accion||(prev?'editar':'crear'),cambios};
  const{hid}=wrH(col,rid,rec,h,alr,false,auto);DB.hist[hid]=h;
  persist();return rid;
}
/* de un formulario, solo lo que la persona cambió: así no se pisa lo que otro guardó mientras estaba abierto */
const solo=(o,c,id)=>id?Object.fromEntries(Object.entries(o).filter(([k,v])=>String(v??'')!==String(c[k]??''))):o;
function del(col,id,label){
  if(!isGen()){alerta('borrar',`${nm(me)} pidió borrar "${label||''}" de ${MODN[col]}.`,id,col,{pendiente:true});toast('Se mandó la solicitud al administrador general. Él decide si se borra.');return false}
  /* una cita terminada vuelve a meter su equipo a la bitácora: si el equipo se borró a propósito, se marca la cita para que no regrese */
  if(col==='equipos'){const cid=DB.equipos[id]?.citaRef||(id.startsWith('eq-')?id.slice(3):'');if(DB.citas[cid])put('citas',cid,{sinBit:true},DB.citas[cid].cliente)}
  delete DB[col][id];const h={mod:MODN[col],ref:id,label:label||'',by:me,at:Date.now(),accion:'borrar',cambios:[]};const hid=uid();
  const b=writeBatch(fs);b.delete(doc(fs,col,id));if(col==='citas'&&V2)b.delete(doc(fs,'montos',id));b.set(doc(fs,col==='movs'?'histA':'hist',hid),h);b.commit().catch(e=>toast('No se pudo borrar: '+e.message));DB.hist[hid]=h;persist();return true}

/* ---------- navegación ---------- */
let tab='agenda';
function allowed(t){const x=TABS.find(a=>a[0]===t);return x&&(x[2]==='all'||x[2]==='tec'||isAdmin())}
function route(){let h=location.hash.slice(1);if(!allowed(h))h='agenda';tab=h;
  $('nav').innerHTML=TABS.filter(t=>allowed(t[0])).map(([k,l])=>`<a href="#${k}"${k===tab?' aria-current="page"':''}>${k==='finanzas'&&isTec()?'Mis gastos':l}</a>`).join('');
  for(const[k]of TABS)$('t-'+k).hidden=k!==tab;renderAll()}
addEventListener('hashchange',()=>{if(OLD==='error')OLD='';route()});
function nuevoDia(){const n=ymd(new Date(Date.now()));if(n===TODAY)return;const v=TODAY;TODAY=n;
  for(const k of['fMes','vMes'])if($(k).value===v.slice(0,7))$(k).value=n.slice(0,7);
  if(ymd(week)===ymd(monday(parse(v))))week=monday(parse(n));if(me&&booted)renderAll()}
setInterval(nuevoDia,30000);addEventListener('focus',nuevoDia);document.addEventListener('visibilitychange',()=>{if(!document.hidden)nuevoDia()});
let czEsp=false;
function renderAll(){
  const R={agenda:rAgenda,finanzas:rFin,cotizador:rCz,ventas:rVen,stock:rStock,deudores:rDeu,cfe:rCfe,mant:rMant,productos:rProd};
  /* si están escribiendo una cantidad en el cotizador se espera, para no quitarles el teclado */
  if(tab==='cotizador'&&cz&&document.activeElement?.matches('#czItems [data-q]'))czEsp=true;else R[tab]?.();rHistBadge();
}
function setWho(){$('bTeam').hidden=$('bBk').hidden=!isGen();$('who').textContent=me?(USERS[me]?.n||auth.currentUser?.email||'')+' · '+(ROLN[USERS[me]?.r]||''):''}
$('suc').innerHTML='<option value="">Todas las sucursales</option>'+SUCS.map(s=>`<option${s===suc?' selected':''}>${s}</option>`).join('');
$('suc').onchange=()=>{suc=$('suc').value;store.set('sic-suc',suc);renderAll()};

/* ---------- Editar / Borrar al lado de cada registro: solo el administrador general ---------- */
const btns=(col,id)=>`<button type="button" class="sm" data-ged="${col}:${esc(id)}">Editar</button> <button type="button" class="sm danger" data-gdl="${col}:${esc(id)}">Borrar</button>`;
const gth=()=>isGen()?'<th></th>':'',gtd=(col,id)=>isGen()?`<td class="ga">${btns(col,id)}</td>`:'',gin=(col,id)=>isGen()?' '+btns(col,id):'';
const EDIT={citas:id=>openCita(id),movs:id=>openMov(id),cots:id=>openCot(id),stock:id=>openStock(id),cfe:id=>openCfe(id),equipos:id=>openEq(id),prods:id=>openProd(id)};
/* en captura: el toque en el botón no debe abrir también el renglón */
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-ged],[data-gdl]');if(!b)return;e.stopPropagation();if(!isGen())return;
  const v=b.dataset.ged||b.dataset.gdl,i=v.indexOf(':'),col=v.slice(0,i),id=v.slice(i+1);if(!DB[col]?.[id]){toast('Ese registro ya no existe');return}
  for(const d of['ldlg','gdlg'])$(d).close();if(b.dataset.ged)EDIT[col](id);else borrar(col,id)},true);
const NOMB={citas:'la cita',movs:'el movimiento de dinero',cots:'la cotización',stock:'el movimiento de stock',cfe:'el trámite',equipos:'el equipo de la bitácora',prods:'el producto'};
const etiq=(col,x)=>col==='cots'?x.folio+' '+x.cliente:col==='movs'?(x.cliente||x.proveedor||'')+' '+money(x.monto):col==='stock'?(x.tipo==='entrada'?'Entrada ':'Salida ')+x.cant+' × '+(DB.prods[x.prod]?.nombre||x.prod).slice(0,40):col==='prods'?x.nombre.slice(0,40):col==='equipos'?x.cliente+' · '+x.equipo:x.cliente;
/* una venta puede tener cita, trámite y pagos: se pregunta qué se va con ella */
function borrar(col,id,listo){const x=DB[col][id],venta=col==='cots'&&x.estado==='Cerrada',lig={cita:[],cfe:[],pagos:[]};
  if(col==='cots'){lig.cita=Object.entries(DB.citas).filter(([,c])=>c.cot===id);
    lig.cfe=Object.entries(DB.cfe).filter(([,c])=>c.cot===id||(!c.cot&&c.cliente===x.cliente&&String(c.proyecto||'').endsWith('· '+x.folio)));
    lig.pagos=Object.entries(DB.movs).filter(([,m])=>m.tipo==='ingreso'&&m.ref===id)}
  const sum=lig.pagos.reduce((s,[,m])=>s+m.monto,0),F=[{k:'_i',t:'html',h:`<p style="margin:0">Se va a borrar ${venta?'la venta':NOMB[col]} <b>${esc(etiq(col,x))}</b>${venta?' por <b>'+money(x.total)+'</b>. También sale de Ventas y Deudores':''}. No se puede deshacer.</p>`}];
  if(lig.cita.length)F.push({k:'cita',l:'Borrar también su cita de instalación ('+lig.cita.map(([,c])=>esc(fmtD(c.fecha))).join(', ')+')',t:'check',w:1,d:true});
  if(lig.cfe.length)F.push({k:'cfe',l:'Borrar también su registro en Trámites CFE',t:'check',w:1,d:true});
  if(lig.pagos.length)F.push({k:'pagos',l:`Borrar también sus pagos en Ingresos (${money(sum)}). Déjalo sin marcar si ese dinero sí entró`,t:'check',w:1});
  openForm(venta?'Borrar venta':'Borrar',F,{},o=>{let n=0;
    const quita=(c,L)=>{for(const[i,y]of L)if(DB[c][i]&&del(c,i,etiq(c,y)))n++};
    if(o.cita)quita('citas',lig.cita);if(o.cfe)quita('cfe',lig.cfe);if(o.pagos)quita('movs',lig.pagos);
    if(DB[col][id]&&del(col,id,etiq(col,x)))n++;listo?.();toast(n>1?'Se borraron '+n+' registros':'Borrado')},null,'Sí, borrar')}
/* corregir una cotización o venta ya guardada */
function openCot(id){const q=DB.cots[id],cer=q.estado==='Cerrada',vs=team().map(([k,u])=>[k,u.n]);if(!vs.some(v=>v[0]===q.vendedor))vs.unshift([q.vendedor||'',nm(q.vendedor)]);
  openForm('Editar '+(cer?'venta':'cotización')+' · '+q.folio,[{k:'cliente',l:'Cliente',w:1,req:1},{k:'telefono',l:'Teléfono',t:'tel'},{k:'direccion',l:'Dirección'},{k:'vendedor',l:'Vendedor',t:'select',o:vs},{k:'total',l:'Total ($)',t:'number',req:1},{k:'fecha',l:'Fecha de la cotización',t:'date',req:1},
    ...(cer?[{k:'cerradaEn',l:'Fecha de la venta',t:'date',req:1}]:[]),{k:'estado',l:'Estado',t:'select',o:cer?['Cerrada','Enviada','Perdida']:['Enviada','Perdida']},
    {k:'_c',t:'html',h:`<p class="note" style="margin:0 0 6px">Para cambiar paneles, conceptos o cantidades, ábrela en el Cotizador. Los pagos se corrigen en Ingresos / egresos.</p><button type="button" class="sm" data-abrir="${esc(id)}">Abrir en el Cotizador</button> <button type="button" class="sm danger" data-gdl="cots:${esc(id)}">Borrar</button>`}],{...q,cerradaEn:q.cerradaEn||q.fecha},
    o=>{if(!(o.total>0)){toast('Falta el total');return false}if(cer&&o.estado!=='Cerrada')o.cerradaEn='';if(o.cliente!=='Cliente general')o.general=false;put('cots',id,solo(o,q,id),q.folio+' '+o.cliente);toast('Cambios guardados')})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-abrir]');if(!b)return;$('gdlg').close();abrirCz(b.dataset.abrir);location.hash='cotizador'});

/* ---------- historial ---------- */
let histSeen=store.get('sic-hseen',0);
const MODL={agenda:'Agenda',finanzas:'Ingresos/egresos',productos:'Productos',stock:'Stock',cfe:'Trámites CFE',cotizador:'Cotizador',mantenimiento:'Mantenimiento'};
const hList=()=>Object.values(DB.hist).sort((a,b)=>b.at-a.at);
const ms=t=>t?.toMillis?.()||(t?.seconds||0)*1000;
const tarde=x=>ms(x.srvAt)-x.at>600000?' · capturado sin señal, llegó '+esc(ago(ms(x.srvAt))):'';
function li(x){const what={crear:'creó',borrar:'eliminó',mover:'movió',editar:'modificó',vender:'registró la venta de',servicio:'registró servicio de',avisar:'mandó aviso a',perder:'marcó como perdida',proteger:'protegió los montos de',restaurar:'recuperó del respaldo'}[x.accion]||'modificó';
  return `<li class="${x.by!==me&&x.at>histSeen?'new':''}"><b>${esc(nm(x.by))}</b> ${what} <b>${esc(x.label)}</b> <span class="pill">${esc(MODL[x.mod]||x.mod)}</span><div class="m">${esc(ago(x.at))}${tarde(x)}</div>
  ${x.cambios?.length?`<ul class="ch">${x.cambios.map(c=>`<li>${esc(c.campo)}: ${c.antes?`<s>${esc(c.antes)}</s> → `:''}<ins>${esc(c.despues===''?'(vacío)':c.despues)}</ins></li>`).join('')}</ul>`:''}</li>`}
function rHistBadge(){const n=hList().filter(x=>x.by!==me&&x.at>histSeen&&(isAdmin()||['agenda','stock','cfe','mantenimiento'].includes(x.mod))).length;$('nHist').hidden=!n;$('nHist').textContent=n}
$('bHist').onclick=()=>{$('hList').innerHTML=hList().filter(x=>isAdmin()||['agenda','stock','cfe','mantenimiento'].includes(x.mod)).slice(0,300).map(li).join('')||'<li>Sin cambios.</li>';$('hdlg').showModal();histSeen=Date.now();store.set('sic-hseen',histSeen);rHistBadge()};
$('hX').onclick=()=>$('hdlg').close();

/* ---------- formulario genérico ---------- */
let gSave=null,gDelete=null;
function openForm(title,fields,data,onSave,onDelete,boton){const gs=$('gfrm').querySelector('[type=submit]');gs.textContent=boton||'Guardar';gs.className=boton?'danger':'pri';
  $('gTitle').textContent=title;
  $('gBody').innerHTML=fields.map(f=>{const v=data[f.k]??f.d??'';const w=f.w?' w':'';
    if(f.t==='select')return`<label class="${w}">${f.l}<select id="g_${f.k}">${f.o.map(o=>{const[val,lab]=Array.isArray(o)?o:[o,o];return`<option value="${esc(val)}"${String(val)===String(v)?' selected':''}>${esc(lab)}</option>`}).join('')}</select></label>`;
    if(f.t==='check')return`<label class="ck${w}"><input type="checkbox" id="g_${f.k}"${v?' checked':''}> ${f.l}</label>`;
    if(f.t==='area')return`<label class="w">${f.l}<textarea id="g_${f.k}" rows="2">${esc(v)}</textarea></label>`;
    if(f.t==='html')return`<div class="w">${f.h}</div>`;
    return`<label class="${w}">${f.l}<input id="g_${f.k}" type="${f.t||'text'}" value="${esc(v)}"${f.t==='number'?' inputmode="decimal" min="0" step="any"':''}${f.list?` list="${f.list}"`:''}${f.req?' required':''}></label>`}).join('');
  gSave=()=>{const o={};for(const f of fields){if(f.t==='html')continue;const e=$('g_'+f.k);let v=f.t==='check'?e.checked:e.value.trim();if(f.t==='number')v=v===''?'':Number(v);o[f.k]=v}return onSave(o)};
  gDelete=onDelete;$('gDel').hidden=!onDelete;$('gdlg').showModal();
}
$('gfrm').addEventListener('submit',e=>{e.preventDefault();if(gSave&&gSave()!==false)$('gdlg').close()});
$('gX').onclick=$('gCancel').onclick=()=>$('gdlg').close();
$('gDel').onclick=()=>{if($('gDel').dataset.s!=='1'){$('gDel').dataset.s='1';$('gDel').textContent='Toca otra vez para confirmar';setTimeout(()=>{$('gDel').dataset.s='';$('gDel').textContent='Eliminar'},4000);return}$('gDel').dataset.s='';$('gDel').textContent='Eliminar';gDelete?.();$('gdlg').close()};

/* ---------- fotos ---------- */
function shrink(file,max=720){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,max/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.62))};im.onerror=rej;im.src=r.result};r.onerror=rej;r.readAsDataURL(file)})}

/* ===================== AGENDA ===================== */
let week=monday(new Date()),editing=null,draftEv=[],draftVf=[],curRef='',curSuc='',base={},fBase=new Map(),fQuit=new Set(),subiendo=0;
const fk=e=>e.fid||e.src;
let view=store.get('agp-view',innerWidth<700?'list':'week');
let seen=store.get('agp-seen2',{});
const splitT=s=>String(s||'').split(/\s*(?:\/|,|\sy\s)\s*/i).map(x=>x.trim()).filter(Boolean);
const citas=()=>Object.entries(DB.citas).map(([id,c])=>({...c,id})).filter(sucOk);
const isFresh=c=>c.updatedBy&&c.updatedBy!==me&&c.updatedAt>(seen[c.id]||0);
function techs(){const m=new Map();for(const c of Object.values(DB.citas))for(const t of splitT(c.tecnicos)){const k=t.toLowerCase();if(!m.has(k))m.set(k,t)}return[...m.values()].sort()}
function card(c){const cls='e-'+(c.estado||'Pendiente').toLowerCase().replace(/ /g,'-');
  return`<div class="card ${cls}${isFresh(c)?' fresh':''}" tabindex="0" draggable="true" data-id="${esc(c.id)}">
  <h4><span class="t">${esc(c.hora)}</span> ${esc(c.cliente||'Sin nombre')}</h4>
  <p>${c.tipo&&c.tipo!=='Instalación'?`<span class="pill p-blue">${esc(c.tipo)}</span> `:''}${esc(c.servicio||'')}</p>
  ${c.tecnicos?`<p>Técnicos: ${esc(c.tecnicos)}</p>`:''}
  <p>${c.estado&&c.estado!=='Pendiente'?esc(c.estado)+' · ':''}${c.costo&&isAdmin()?money(c.costo):''}${(c.ev?.length||0)+(c.fotos?.length||0)?' · 📷 '+((c.ev?.length||0)+(c.fotos?.length||0)):''}${!suc?' · '+esc(c.suc||'Colima'):''}</p>
  ${c.updatedBy==='excel'?'<div class="by">Desarrollador Antonio M</div>':c.updatedBy?`<div class="by">Modificó: ${esc(nm(c.updatedBy))}, ${esc(ago(c.updatedAt))}</div>`:''}${isGen()?`<div class="ga">${btns('citas',c.id)}</div>`:''}</div>`}
function rAgenda(){
  /* el domingo solo aparece si tiene citas */
  const dom=new Date(week);dom.setDate(dom.getDate()+6);const nd=citas().some(c=>c.fecha===ymd(dom))?7:6;
  const days=[...Array(nd)].map((_,i)=>{const d=new Date(week);d.setDate(d.getDate()+i);return d});const end=days[nd-1];$('grid').style.gridTemplateColumns=nd===7?'64px repeat(7,minmax(170px,1fr))':'';
  $('wk').textContent='Semana del '+days[0].getDate()+' '+MES[days[0].getMonth()]+' al '+end.getDate()+' '+MES[end.getMonth()];
  const q=$('q').value.trim().toLowerCase(),tec=$('fTec').value.toLowerCase();
  const all=citas(),inWeek=all.filter(c=>days.some(d=>ymd(d)===c.fecha));
  const list=view==='list';$('gwrap').hidden=list;$('lst').hidden=!list;$('vWeek').setAttribute('aria-pressed',!list);$('vList').setAttribute('aria-pressed',list);
  if(list){$('lst').innerHTML=days.map(d=>{const f=ymd(d);const cs=inWeek.filter(c=>c.fecha===f).sort((a,b)=>(a.hora||'').localeCompare(b.hora||''));
    return`<section><h3 class="${f===TODAY?'today':''}">${DIAS[d.getDay()]}<small>${d.getDate()} ${MES[d.getMonth()]}</small><button type="button" class="add" data-f="${f}" data-h="9">+ Cita</button></h3><div class="cs">${cs.map(card).join('')||'<div class="note" style="margin:0">Sin citas</div>'}</div></section>`}).join('')}
  else{let h='<div class="dh"></div>'+days.map(d=>`<div class="dh${ymd(d)===TODAY?' today':''}">${DIAS[d.getDay()]}<small>${d.getDate()} ${MES[d.getMonth()]}</small></div>`).join('');
    for(const hr of HORAS){h+=`<div class="hr">${String(hr).padStart(2,'0')}:00</div>`;
      for(const d of days){const f=ymd(d);const ls=inWeek.filter(c=>c.fecha===f&&Math.min(18,Math.max(8,parseInt(c.hora)||8))===hr).sort((a,b)=>(a.hora||'').localeCompare(b.hora||''));
        if(hr===LUNCH&&!ls.length){h+='<div class="slot lunch">Hora de comida del personal operativo</div>';continue}
        h+=`<div class="slot${hr===LUNCH?' lunch':''}" data-f="${f}" data-h="${hr}">${ls.map(card).join('')}<button type="button" class="add" data-f="${f}" data-h="${hr}" aria-label="Nueva cita">+</button></div>`}}
    $('grid').innerHTML=h}
  const ts=techs(),cur=$('fTec').value;
  $('fTec').innerHTML='<option value="">Todos los técnicos</option>'+ts.map(t=>`<option${t===cur?' selected':''}>${esc(t)}</option>`).join('');
  $('dl_tec').innerHTML=[...new Set(Object.values(DB.citas).map(c=>c.tecnicos).filter(Boolean))].map(t=>`<option value="${esc(t)}">`).join('');
  $('dl_serv').innerHTML=[...new Set(Object.values(DB.citas).map(c=>c.servicio).filter(Boolean))].map(t=>`<option value="${esc(t)}">`).join('');
  if(q||tec)for(const el of document.querySelectorAll('#t-agenda .card')){const c=DB.citas[el.dataset.id];const txt=Object.values(LABELS.citas).length&&Object.keys(LABELS.citas).map(k=>c[k]).join(' ').toLowerCase();el.classList.toggle('hide',!txt.includes(q)||(tec&&!splitT(c.tecnicos).map(x=>x.toLowerCase()).includes(tec)))}
  const act=inWeek.filter(c=>c.estado!=='Cancelado');
  $('stats').innerHTML=`<span><b>${act.length}</b> citas esta semana</span><span><b>${act.filter(c=>c.tipo==='Levantamiento').length}</b> levantamientos</span><span><b>${act.filter(c=>c.estado==='Terminado').length}</b> terminadas</span>`+(isAdmin()?`<span><b>${money(act.reduce((s,c)=>s+(+c.costo||0),0))}</b> en proyectos</span>`:'');
  const sig=all.filter(c=>c.fecha>ymd(dom)&&c.estado!=='Cancelado').sort((a,b)=>(a.fecha+a.hora).localeCompare(b.fecha+b.hora));
  if(sig.length)$('stats').insertAdjacentHTML('beforeend',`<button type="button" class="sm" id="bSig" data-f="${esc(sig[0].fecha)}">${sig.length===1?'1 cita':sig.length+' citas'} después de esta semana. La siguiente: ${esc(sig[0].cliente)}, ${esc(fmtD(sig[0].fecha))} ›</button>`);
  if(isTec())$('stats').insertAdjacentHTML('beforeend','<span class="note" style="margin:0">Ves las citas de 7 días atrás a 14 días adelante.</span>');
}
/* el técnico solo recibe unas semanas de citas y no sabe cuál es el último folio: usa uno propio para no repetir */
function nextFolio(){if(isTec()){const x=new Date(Date.now()),p=n=>String(n).padStart(2,'0');return'T-'+p(x.getMonth()+1)+p(x.getDate())+'-'+p(x.getHours())+p(x.getMinutes())+p(x.getSeconds())}
  let n=0;for(const c of Object.values(DB.citas)){if(/^T-/.test(c.folio||''))continue;const m=String(c.folio||'').match(/(\d+)\s*$/);if(m)n=Math.max(n,+m[1])}return'F-'+String(n+1).padStart(4,'0')}
const CF=['equipo','detalle','fecha','hora','tipo','estado','folio','tecnicos','cliente','telefono','domicilio','servicio','costo','anticipo','finiquito','notas'];
function openCita(id,preset){
  const c=id?DB.citas[id]:{fecha:preset?.f||TODAY,hora:String(preset?.h??9).padStart(2,'0')+':00',estado:'Pendiente',tipo:'Instalación',...(preset?.data||{})};if(!c)return;curRef=c.equipoRef||'';curSuc=c.suc||'';
  editing=id||null;draftEv=[...(c.ev||[])];draftVf=[...(c.fotos||[])];fQuit=new Set();fBase=new Map([...draftEv,...draftVf].map(e=>[fk(e),e.nota||'']));draftEv=draftEv.map(x=>({...x}));draftVf=draftVf.map(x=>({...x}));
  if(id){seen[id]=Date.now();store.set('agp-seen2',seen)}
  $('dTitle').textContent=id?(c.cliente||'Cita'):'Nueva cita';
  for(const k of CF)$('f_'+k).value=c[k]??'';
  if(!$('f_tipo').value)$('f_tipo').value='Instalación';if(!$('f_estado').value)$('f_estado').value='Pendiente';
  base={};for(const k of CF)base[k]=$('f_'+k).value.trim();
  /* el técnico no cambia de quién es la cita: el servidor tampoco lo deja */
  for(const k of['cliente','telefono'])$('f_'+k).readOnly=isTec()&&!!id;
  for(const k of['costo','anticipo','finiquito'])$('f_'+k).closest('label').hidden=!isAdmin();
  $('bSaldo').closest('.mrow').hidden=!isAdmin();
  $('dDel').hidden=!id;$('dDone').hidden=c.estado==='Terminado';
  calc();links();drawEv();drawVf();tipoUI();
  const hs=hList().filter(x=>x.mod==='agenda'&&x.ref===id);
  $('dHist').innerHTML=id?`<h3 class="sub">Historial de esta cita</h3><ul class="log">${hs.map(li).join('')||'<li class="m">Sin cambios.</li>'}</ul>`:'';
  $('dlg').showModal();rAgenda();
}
function figs(arr,kind){loadPh(arr,()=>{if($('dlg').open){drawEv();drawVf()}});return arr.map((e,i)=>`<figure><img src="${esc(phSrc(e))}" alt="${esc(e.t)}"><figcaption><b>${esc(e.t)}</b> · ${esc(nm(e.by))}, ${esc(ago(e.at||Date.now()))}<textarea rows="2" data-cap="${kind}:${i}" placeholder="Describe la foto: condiciones, qué se ve, qué falta…" aria-label="Comentario de la foto">${esc(e.nota||'')}</textarea></figcaption>${e.by===me||isAdmin()?`<button type="button" data-rmf="${kind}:${i}">Quitar</button>`:''}</figure>`).join('')}
function drawEv(){$('evG').innerHTML=figs(draftEv,'ev')||'<p class="note" style="margin:0">Aún no hay fotos.</p>'}
function drawVf(){$('vfG').innerHTML=figs(draftVf,'vf')||'<p class="note" style="margin:0">Aún no hay fotos de la visita.</p>'}
/* junta mis fotos con las que otro haya subido mientras tenía abierta la cita */
function junta(cur,mias){const m=new Map(mias.map(e=>[fk(e),e]));cur=cur||[];const ya=new Set(cur.map(fk));
  return[...cur.filter(e=>!fQuit.has(fk(e))).map(e=>{const d=m.get(fk(e));return d&&(d.nota||'')!==(fBase.get(fk(e))??'')?{...e,nota:d.nota}:{...e}}),...mias.filter(e=>!ya.has(fk(e))&&!fBase.has(fk(e))).map(e=>({...e}))]}
function savePhotos(silent){if(!editing)return;const c=DB.citas[editing];if(!c)return;
  const ev=junta(c.ev,draftEv),fotos=junta(c.fotos,draftVf);
  if(silent){c.ev=ev;c.fotos=fotos;c.updatedBy=me;c.updatedAt=Date.now();wrH('citas',editing,c,{mod:'agenda',ref:editing,label:c.cliente,by:me,accion:'editar',cambios:[{campo:'Comentario de foto',antes:'',despues:'actualizado'}]});persist()}
  else put('citas',editing,{ev,fotos},c.cliente);
  for(const e of[...draftEv,...draftVf])fBase.set(fk(e),e.nota||'')}
async function addPhotos(files,arr,tipo){let mal=0;subiendo++;try{for(const f of files){try{arr.push(await newPhoto(f,1000,{t:tipo,nota:''}))}catch{mal++}}}finally{subiendo--}
  if(arr!==draftEv&&arr!==draftVf){toast('Se cerró la cita antes de terminar de subir las fotos. Súbelas otra vez.',true);return false}
  if(mal)toast(mal===1?'No se pudo leer una foto. Prueba con otra o tómala de nuevo.':'No se pudieron leer '+mal+' fotos.',true);return arr.length>0}
$('vfFile').addEventListener('change',async e=>{const fs=[...e.target.files];e.target.value='';if(!await addPhotos(fs,draftVf,$('vfTipo').value))return;drawVf();savePhotos();toast(editing?'Fotos guardadas. Escribe abajo de cada una qué se ve.':'Fotos agregadas. Se guardan al crear la cita.')});
$('evFile').addEventListener('change',async e=>{const fs=[...e.target.files];e.target.value='';if(!await addPhotos(fs,draftEv,$('evTipo').value))return;drawEv();savePhotos();if(editing)toast('Fotos guardadas')});
for(const g of['evG','vfG']){
  $(g).addEventListener('click',e=>{const b=e.target.closest('[data-rmf]');if(!b)return;const[k,i]=b.dataset.rmf.split(':');const[x]=(k==='ev'?draftEv:draftVf).splice(+i,1);if(x)fQuit.add(fk(x));k==='ev'?drawEv():drawVf();savePhotos()});
  $(g).addEventListener('input',e=>{const t=e.target.closest('[data-cap]');if(!t)return;const[k,i]=t.dataset.cap.split(':');(k==='ev'?draftEv:draftVf)[+i].nota=t.value});
  $(g).addEventListener('change',e=>{const t=e.target.closest('[data-cap]');if(!t)return;savePhotos(true);if(editing){t.insertAdjacentHTML('afterend','<span class="saved">Comentario guardado</span>');setTimeout(()=>t.nextElementSibling?.classList.contains('saved')&&t.nextElementSibling.remove(),2000)}});
}
function tipoUI(){const t=$('f_tipo').value;const show=t==='Revisión'||t==='Garantía';$('lDetalle').hidden=!show;$('lDetT').textContent=t==='Garantía'?'Detalle de la garantía (qué falla, qué cubre, equipo y fecha de compra)':'Detalle de la revisión (qué se va a revisar o qué reporta el cliente)';
  const eq=$('f_equipo').value||detectEq($('f_servicio').value);$('eqNote').textContent=t==='Instalación'?'Al terminarla entra a la bitácora como '+eq+', con mantenimiento cada '+(EQF[eq]||12)+' meses.':curRef?'Ligada a la bitácora de mantenimiento.':''}
$('f_tipo').addEventListener('change',tipoUI);$('f_equipo').addEventListener('change',tipoUI);$('f_servicio').addEventListener('input',tipoUI);
function calc(){const v=k=>+$('f_'+k).value||0,s=v('costo')-v('anticipo')-v('finiquito');$('money').innerHTML=`Pagado: <b>${money(v('anticipo')+v('finiquito'))}</b> de ${money(v('costo'))} · Saldo: <b style="color:${s>0?'var(--hot)':'var(--ok)'}">${money(s)}</b>`}
function links(){
  const tel=$('f_telefono').value.replace(/\D/g,''),dom=$('f_domicilio').value.trim();let h='';
  if(tel.length>=10){const wa=tel.length===10?'52'+tel:tel;const msg=encodeURIComponent('Hola '+($('f_cliente').value.trim().split(' ')[0]||'')+', le confirmamos su cita de '+($('f_servicio').value.trim()||'servicio')+' el '+fmtD($('f_fecha').value)+' a las '+$('f_hora').value+'.');h+=`<a class="wa" href="https://wa.me/${wa}?text=${msg}" target="_blank" rel="noopener">Confirmar por WhatsApp</a>`}
  if(dom)h+=`<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(dom)}" target="_blank" rel="noopener">Ver en Google Maps</a>`;
  $('links').innerHTML=h;$('links').hidden=!h;
  const f=$('f_fecha').value,hr=parseInt($('f_hora').value);const other=Object.entries(DB.citas).filter(([i,c])=>i!==editing&&c.fecha===f&&parseInt(c.hora)===hr&&c.estado!=='Cancelado').map(([,c])=>c);
  let w=other.length?'Ojo: a esa hora ya hay '+other.map(c=>c.cliente+(c.tecnicos?' ('+c.tecnicos+')':'')).join(', ')+'.':'';if(hr===LUNCH)w+=' Es la hora de comida del personal operativo.';$('warn').hidden=!w;$('warn').textContent=w.trim();
}
for(const k of['costo','anticipo','finiquito'])$('f_'+k).addEventListener('input',calc);
for(const k of['telefono','domicilio','fecha','hora','cliente','servicio'])$('f_'+k).addEventListener('input',links);
$('bSaldo').onclick=()=>{const v=k=>+$('f_'+k).value||0;if(!v('costo')){toast('Primero escribe el costo');return}$('f_finiquito').value=Math.max(0,v('costo')-v('anticipo'));calc()};
$('frm').addEventListener('submit',e=>{e.preventDefault();
  const d={};for(const k of CF){let v=$('f_'+k).value.trim();if(['costo','anticipo','finiquito'].includes(k))v=v===''?'':Number(v);d[k]=v}
  if(!d.cliente||!d.fecha||!d.hora){toast('Falta fecha, hora o cliente');return}
  if(subiendo){toast('Espera a que terminen de subir las fotos.');return}
  if(e.submitter?.id==='dDone')d.estado='Terminado';if(!editing&&!d.folio)d.folio=nextFolio();
  const act=editing&&DB.citas[editing],was=act?.estado||'',nombre=d.cliente;
  if(act){/* solo se guarda lo que se cambió: lo demás queda como lo haya dejado la última persona */
    for(const k of CF)if(String(d[k])===base[k]||(d[k]!==''&&typeof d[k]==='number'&&base[k]!==''&&d[k]===Number(base[k])))delete d[k];
    d.ev=junta(act.ev,draftEv);d.fotos=junta(act.fotos,draftVf)}
  else{d.ev=draftEv;d.fotos=draftVf;if(curSuc)d.suc=curSuc}
  if(curRef)d.equipoRef=curRef;const id=put('citas',editing,d,nombre);if(!id){$('dlg').close();return}Object.assign(d,{...DB.citas[id]});
  if(d.estado==='Terminado'&&was!=='Terminado'&&isAdmin()){if(d.tipo==='Instalación')eqFromCita(id);else if(d.equipoRef)servDone(d.equipoRef,d.fecha,d.tipo,d.detalle||d.notas||d.servicio,id)}seen[id]=Date.now();store.set('agp-seen2',seen);$('dlg').close();toast(editing?'Cambios guardados':'Cita creada')});
$('dX').onclick=$('dCancel').onclick=()=>$('dlg').close();
$('dDel').onclick=()=>{if($('dDel').dataset.s!=='1'){$('dDel').dataset.s='1';$('dDel').textContent='Toca otra vez';setTimeout(()=>{$('dDel').dataset.s='';$('dDel').textContent='Eliminar'},4000);return}$('dDel').dataset.s='';$('dDel').textContent='Eliminar';const c=DB.citas[editing];const gone=del('citas',editing,c?.cliente);$('dlg').close();if(gone)toast('Cita eliminada')};
$('dOrden').onclick=()=>{const g=k=>$('f_'+k).value;const fotos=draftEv.map(e=>({src:phSrc(e),texto:e.t}));
  const o={folio:g('folio')||'(sin folio)',emitida:fmtD(TODAY),por:USERS[me].n,fotos,datos:[['Cliente',g('cliente')],['Teléfono',g('telefono')],['Domicilio',g('domicilio')],['Fecha',fmtD(g('fecha'))+' '+g('hora')],['Técnicos',g('tecnicos')],['Trabajo',g('tipo')+': '+g('servicio')],['Notas / material',g('notas')]]};
  sheet('Orden de ejecución',`<div class="top"><div><div class="co"><img src="logo.png" alt="SICOL"></div><b>SERVICIOS INTEGRALES DE COLIMA</b><br>Orden de ejecución ${esc(g('folio')||'(sin folio)')}</div><div style="text-align:right">Emitida: ${esc(fmtD(TODAY))}<br>Por: ${esc(USERS[me].n)}</div></div>
  <table><tr><th>Cliente</th><td>${esc(g('cliente'))}</td><th>Teléfono</th><td>${esc(g('telefono'))}</td></tr><tr><th>Domicilio</th><td colspan="3">${esc(g('domicilio'))}</td></tr>
  <tr><th>Fecha</th><td>${esc(fmtD(g('fecha')))} ${esc(g('hora'))}</td><th>Técnicos</th><td>${esc(g('tecnicos'))}</td></tr><tr><th>Trabajo</th><td colspan="3">${esc(g('tipo'))}: ${esc(g('servicio'))}</td></tr><tr><th>Notas / material</th><td colspan="3">${esc(g('notas'))}</td></tr></table>
  <h3 style="margin-top:14px;font-size:14px">Evidencias del levantamiento</h3>${draftEv.length?`<div class="ph">${draftEv.map(e=>`<figure style="margin:0"><img src="${esc(phSrc(e))}" alt=""><figcaption style="font-size:11px">${esc(e.t)}</figcaption></figure>`).join('')}</div>`:'<p>Sin fotos.</p>'}
  <div class="firma"><div>Responsable de la cuadrilla</div><div>Cliente (conformidad)</div></div>`,{nombre:archivo('Orden',g('folio'),g('cliente')),hacer:()=>pdfOrden(o),texto:'Orden de ejecución '+o.folio})};
$('bNew').onclick=()=>openCita(null,{f:TODAY});
$('bPrev').onclick=()=>{week.setDate(week.getDate()-7);rAgenda()};$('bNext').onclick=()=>{week.setDate(week.getDate()+7);rAgenda()};$('bToday').onclick=()=>{week=monday(new Date());rAgenda()};
$('q').addEventListener('input',rAgenda);$('fTec').addEventListener('change',rAgenda);
$('vWeek').onclick=()=>{view='week';store.set('agp-view',view);rAgenda()};$('vList').onclick=()=>{view='list';store.set('agp-view',view);rAgenda()};
$('t-agenda').addEventListener('click',e=>{const sg=e.target.closest('#bSig');if(sg){week=monday(parse(sg.dataset.f));rAgenda();return}const a=e.target.closest('.add');if(a){openCita(null,{f:a.dataset.f,h:+a.dataset.h});return}const c=e.target.closest('.card');if(c)openCita(c.dataset.id)});
$('t-agenda').addEventListener('keydown',e=>{const c=e.target.closest('.card');if(c&&!e.target.closest('button')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openCita(c.dataset.id)}});
let drag=null;
document.addEventListener('dragstart',e=>{const c=e.target.closest?.('.card');if(c){drag=c.dataset.id;e.dataTransfer.setData('text/plain',drag)}});
document.addEventListener('dragover',e=>{const s=e.target.closest?.('.slot[data-f]');if(s&&drag){e.preventDefault();document.querySelectorAll('.over').forEach(x=>x!==s&&x.classList.remove('over'));s.classList.add('over')}});
document.addEventListener('drop',e=>{const s=e.target.closest?.('.slot[data-f]');if(!s||!drag)return;e.preventDefault();const id=drag;drag=null;const c=DB.citas[id];if(!c)return;
  const h=+s.dataset.h,hora=parseInt(c.hora)===h?c.hora:String(h).padStart(2,'0')+':'+((c.hora||'').split(':')[1]||'00');if(c.fecha===s.dataset.f&&hora===c.hora){rAgenda();return}
  put('citas',id,{fecha:s.dataset.f,hora},c.cliente,'mover');seen[id]=Date.now();store.set('agp-seen2',seen);toast('Cita movida a '+fmtD(s.dataset.f)+' '+hora)});
document.addEventListener('dragend',()=>{drag=null;document.querySelectorAll('.over').forEach(x=>x.classList.remove('over'))});

/* ===================== FINANZAS ===================== */
const METS=['Efectivo','Transferencia','Tarjeta'];
let fFil='todos';$('fMes').value=ym(new Date());
const movs=()=>Object.entries(DB.movs).map(([id,m])=>({...m,id})).filter(sucOk);
function monthsBack(n){const out=[];const d=new Date();d.setDate(1);for(let i=n-1;i>=0;i--){const x=new Date(d);x.setMonth(x.getMonth()-i);out.push(ym(x))}return out}
function rFin(){
  const mes=$('fMes').value||ym(new Date());if(mes<=CORTE().slice(0,7))loadOld();const all=movs(),ms=all.filter(m=>m.fecha.slice(0,7)===mes);
  const ing=ms.filter(m=>m.tipo==='ingreso').reduce((s,m)=>s+m.monto,0),egr=ms.filter(m=>m.tipo==='egreso').reduce((s,m)=>s+m.monto,0),ut=ing-egr;
  const pend=ms.filter(m=>m.tipo==='ingreso'&&!finiq(m)).length;
  $('fK').innerHTML=`<div class="kpi g"><span>Ingresos de ${MESL[+mes.slice(5)-1]}</span><b>${money(ing)}</b></div><div class="kpi r"><span>Egresos</span><b>${money(egr)}</b></div>${isGen()?`<div class="kpi ${ut>=0?'g':'r'}"><span>Utilidad (ingresos − egresos)</span><b>${money(ut)}</b></div>`:''}<div class="kpi"><span>Ingresos sin finiquitar</span><b>${pend}</b></div>`;
  $('fChart').closest('.panel').hidden=!isGen();$('fMet').closest('.panel').hidden=!isGen();$('fK').hidden=!isGen();$('fChart').closest('.cols').hidden=!isGen();$('bIng').hidden=isTec();$('fChips').hidden=isTec();
  document.querySelector('#t-finanzas h2').textContent=isTec()?'Mis gastos':'Ingresos y egresos';$('bEgr').textContent=isTec()?'+ Cargar gasto con ticket':'+ Egreso';
  const mm=monthsBack(6),vals=mm.map(k=>{const x=all.filter(m=>m.fecha.slice(0,7)===k);return[x.filter(m=>m.tipo==='ingreso').reduce((s,m)=>s+m.monto,0),x.filter(m=>m.tipo==='egreso').reduce((s,m)=>s+m.monto,0)]});
  const mx=Math.max(1,...vals.flat());
  $('fChart').innerHTML=mm.map((k,i)=>{const[a,b]=vals[i];return`<div><b style="color:${a-b>=0?'var(--ok)':'var(--hot)'}">${money(Math.round((a-b)/1000))}k</b><div class="bars"><i style="height:${a/mx*100}%" title="Ingresos ${money(a)}"></i><i class="eg" style="height:${b/mx*100}%" title="Egresos ${money(b)}"></i></div>${MES[+k.slice(5)-1]}</div>`}).join('');
  const byM=t=>METS.map(m=>[m,ms.filter(x=>x.tipo===t&&x.metodo===m).reduce((s,x)=>s+x.monto,0)]);const mx2=Math.max(1,...byM('ingreso').map(x=>x[1]),...byM('egreso').map(x=>x[1]));
  $('fMet').innerHTML='<p class="note" style="margin:0 0 4px">Ingresos</p>'+byM('ingreso').map(([m,v])=>`<div class="hbar"><span>${m}</span><i style="width:${v/mx2*100}%"></i><b>${money(v)}</b></div>`).join('')+'<p class="note" style="margin:10px 0 4px">Egresos</p>'+byM('egreso').map(([m,v])=>`<div class="hbar"><span>${m}</span><i class="eg" style="width:${v/mx2*100}%"></i><b>${money(v)}</b></div>`).join('')+'<p class="note">Lo que debe haber en caja: <b>'+money(byM('ingreso')[0][1]-byM('egreso')[0][1])+'</b> en efectivo.</p>';
  const F=[['todos','Todos'],['ingreso','Ingresos'],['egreso','Egresos'],['pend','Sin finiquitar'],...METS.map(m=>[m,m])];
  $('fChips').innerHTML=F.map(([k,l])=>`<button type="button" data-ff="${k}" aria-pressed="${fFil===k}">${l}</button>`).join('');
  const rows=ms.filter(m=>fFil==='todos'||m.tipo===fFil||(fFil==='pend'&&m.tipo==='ingreso'&&!finiq(m))||m.metodo===fFil).sort((a,b)=>b.fecha.localeCompare(a.fecha));
  $('fTab').innerHTML='<thead><tr><th>Fecha</th><th>Tipo</th><th>Cliente / proveedor</th><th>Concepto</th><th>Método</th><th>Estado</th><th class="n">Monto</th>'+gth()+'</tr></thead><tbody>'+(rows.map(m=>`<tr class="click" data-mv="${esc(m.id)}"><td>${fmtS(m.fecha)}</td><td><span class="pill ${m.tipo==='ingreso'?'p-ok':'p-red'}">${m.tipo==='ingreso'?'Ingreso':'Egreso'}</span></td><td>${esc(m.cliente||m.proveedor||'')}</td><td>${esc(m.concepto)}</td><td>${esc(m.metodo)}</td><td>${m.tipo==='ingreso'?(finiq(m)?'<span class="pill p-ok">Finiquitado</span>':'<span class="pill p-amb">Pendiente</span>'):(m.ev?.length?'<span class="pill p-blue">Con factura</span>':'<span class="pill">Sin evidencia</span>')}</td><td class="n" style="color:${m.tipo==='ingreso'?'var(--ok)':'var(--hot)'}">${m.tipo==='egreso'?'−':''}${money(m.monto)}</td>${gtd('movs',m.id)}</tr>`).join('')||'<tr><td colspan="8" class="empty">Sin movimientos este mes.</td></tr>')+'</tbody>';
}
$('fMes').addEventListener('change',rFin);
$('fChips').addEventListener('click',e=>{const b=e.target.closest('[data-ff]');if(b){fFil=b.dataset.ff;rFin()}});
let movEv=[],movSub=0;
function openMov(id,tipo,pre){const m=id?DB.movs[id]:{tipo,fecha:TODAY,metodo:'Efectivo',finiquitado:false,...(pre||{})};tipo=m.tipo;movEv=[...(m.ev||[])];
  const fs=[{k:'fecha',l:'Fecha',t:'date',req:1},{k:'metodo',l:'Método de pago',t:'select',o:METS},
    tipo==='ingreso'?{k:'cliente',l:'Cliente',w:1,list:'dl_cli',req:1}:{k:'proveedor',l:'Proveedor',w:1,req:1},
    {k:'concepto',l:'Concepto',w:1},{k:'monto',l:'Monto ($)',t:'number',req:1}];
  if(tipo==='ingreso')fs.push({k:'finiquitado',l:'Finiquitado (ya pagó todo)',t:'check'});
  if(tipo==='egreso')fs.push({k:'_ev',t:'html',h:`<div class="ev"><h3>Evidencia de la factura</h3>${id&&!isGen()?'<p class="note" style="margin:0">La foto se sube al registrar el egreso. Después solo la agrega el administrador general.</p>':'<div class="upl"><label class="btn">Subir foto de la factura<input type="file" id="mvFile" accept="image/*" multiple></label></div>'}<div class="evg" id="mvG"></div></div>`});
  fs.push({k:'_cli',t:'html',h:`<datalist id="dl_cli">${[...new Set(Object.values(DB.cots).map(q=>q.cliente))].map(c=>`<option value="${esc(c)}">`).join('')}</datalist>`});
  openForm((id?'Editar ':isTec()?'Cargar gasto':'Nuevo ')+(isTec()&&!id?'':tipo),fs,m,o=>{if(!o.monto||o.monto<0){toast('Escribe el monto');return false}
    if(movSub){toast('Espera a que termine de subir la foto.');return false}
    if(!id&&isTec()&&tipo==='egreso'&&!movEv.length){toast('Sube la foto del ticket para poder guardar el gasto');return false}
    if(id&&!isGen()){const ch=['monto','fecha','metodo','concepto','cliente','proveedor','finiquitado'].filter(k=>String(o[k]??'')!==String(m[k]??''));if(!ch.length)return;toast('Un movimiento ya guardado solo lo corrige el administrador general. Se le avisó para que lo revise.');alerta('bloqueado',`${nm(me)} quiso corregir un ${tipo} de ${money(m.monto)} (${m.cliente||m.proveedor||''}): `+ch.map(k=>k+' '+(m[k]??'')+' → '+(o[k]??'')).join(', ')+'.',id,'movs');return false}
    let rara=false;if(!isGen()&&(o.fecha<ymd(new Date(Date.now()-3*864e5))||o.fecha>ymd(new Date(Date.now()+864e5))))rara=true;o.tipo=tipo;if(m.ref)o.ref=m.ref;if(m.suc)o.suc=m.suc;if(tipo==='egreso')o.ev=movEv;const nid=put('movs',id,o,(o.cliente||o.proveedor)+' '+money(o.monto));if(rara)alerta('fecha',`${nm(me)} registró un ${tipo} de ${money(o.monto)} con fecha ${fmtD(o.fecha)}, distinta a hoy.`,nid,'movs');toast('Guardado')},id?()=>del('movs',id,(m.cliente||m.proveedor)+' '+money(m.monto)):null);
  if(tipo==='egreso'){const draw=()=>{loadPh(movEv,()=>$('gdlg').open&&draw());$('mvG').innerHTML=movEv.map((e,i)=>`<figure><img src="${esc(phSrc(e))}" alt="Factura">${id&&!isGen()?'':`<button type="button" data-rm="${i}">Quitar</button>`}</figure>`).join('')};draw();
    if($('mvFile'))$('mvFile').onchange=async e=>{const L=[...e.target.files],mio=movEv;e.target.value='';let mal=0;movSub++;try{for(const f of L){try{mio.push(await newPhoto(f,1100,{t:'Factura'},true))}catch{mal++}}}finally{movSub--}if(mal)toast('No se pudo leer la foto. Tiene que ser una imagen (no PDF).');if(mio===movEv&&$('mvG'))draw()};
    $('mvG').onclick=e=>{const b=e.target.closest('[data-rm]');if(b){movEv.splice(+b.dataset.rm,1);draw()}}}
}
$('bIng').onclick=()=>openMov(null,'ingreso');$('bEgr').onclick=()=>openMov(null,'egreso');
$('fTab').addEventListener('click',e=>{const r=e.target.closest('[data-mv]');if(r)openMov(r.dataset.mv)});

/* ===================== COTIZADOR ===================== */
const CATS=['Inversores','Paneles','Estructura','Material eléctrico','Mano de obra','Adicionales'];
let czCat='Inversores',cz=null;
function newCz(){cz={id:null,qty:{},price:{},extra:[]};$('czGen').checked=false;for(const k of['czNom','czTel','czDir','czN'])$(k).value='';$('czVen').value=me;$('czInfo').textContent=''}
const prods=()=>Object.entries(DB.prods).map(([id,p])=>({...p,id}));
const czProds=()=>[...prods(),...(cz?.extra||[]).map(x=>({...x,unidad:'pieza',extra:true}))];
const czFind=id=>czProds().find(p=>p.id===id);
const pr=p=>cz.price[p.id]!=null?cz.price[p.id]:p.precio;
function autoQty(p,n){if(p.unidad==='panel')return n*(p.mult||1);if(p.unidad==='kit')return n?Math.ceil(n/(p.mult||16)):0;return null}
function czLines(){const n=+$('czN').value||0;return czProds().map(p=>{const a=autoQty(p,n);const q=cz.qty[p.id]!=null?cz.qty[p.id]:(a??0);return{id:p.id,cat:p.cat,nombre:p.nombre,precio:pr(p),cant:+q||0}}).filter(x=>x.cant>0)}
function czTabs(){$('czTabs').innerHTML=CATS.map(c=>{const n=czLines().filter(l=>l.cat===c).length;return`<button type="button" data-cat="${c}" aria-pressed="${c===czCat}">${c}${n?` (${n})`:''}</button>`}).join('')}
function rCz(){
  if(!cz)newCz();
  $('czVen').innerHTML=team().map(([k,u])=>`<option value="${k}">${esc(u.n)}</option>`).join('');$('czVen').value=cz.ven||me;
  document.querySelectorAll('.czd').forEach(x=>x.hidden=$('czGen').checked);
  czTabs();
  const n=+$('czN').value||0;
  $('czItems').innerHTML=czProds().filter(p=>p.cat===czCat).map(p=>{const a=autoQty(p,n);const q=cz.qty[p.id]!=null?cz.qty[p.id]:(a??'');const changed=cz.price[p.id]!=null&&cz.price[p.id]!==p.precio;
    return`<div class="it"><div>${esc(p.nombre)}<small>${money2(pr(p))} ${p.unidad==='panel'?'por panel':p.unidad==='kit'?'por kit de '+(p.mult||16)+' paneles':'por pieza'}${changed?` <span class="pill p-amb">precio cambiado (lista ${money2(p.precio)})</span>`:''}${p.extra?' <span class="pill p-blue">agregado</span>':''}</small>
    <span class="row-act"><button type="button" class="sm" data-pz="${esc(p.id)}">Cambiar precio</button>${p.extra?'':gin('prods',p.id)}${p.extra?` <button type="button" class="sm danger" data-rmx="${esc(p.id)}">Quitar</button>`:''}</span></div>
    <div><input type="number" min="0" inputmode="numeric" data-q="${esc(p.id)}" value="${esc(q)}" aria-label="Cantidad">${a!=null&&cz.qty[p.id]==null&&n?'<div class="auto">automático</div>':''}</div><div class="n">${money2((+q||0)*pr(p))}</div></div>`}).join('')+`<div style="padding:12px 0"><button type="button" class="pri" id="czAdd">+ Agregar otro concepto</button></div>`;
  czSum();
}
$('czN').addEventListener('input',rCz);$('czGen').addEventListener('change',rCz);$('czVen').addEventListener('change',()=>{cz.ven=$('czVen').value});
function czSum(){const ls=czLines(),t=czTotal(ls);
  $('czSum').innerHTML=(ls.map(l=>`<div class="hbar" style="grid-template-columns:1fr auto"><span style="font-size:13px">${esc(l.cant)} × ${esc(l.nombre.slice(0,48))}${l.nombre.length>48?'…':''}</span><b>${money2(l.precio*l.cant)}</b></div>`).join('')||'<p class="note">Agrega cantidades en las pestañas.</p>')+`<div class="kpi" style="margin-top:10px"><span>Total</span><b>${money2(t)}</b></div>`;
  $('czWa').hidden=!ls.length;if(ls.length)cargarPdf().catch(()=>{});
  return t}
$('czItems').addEventListener('focusout',()=>setTimeout(()=>{if(czEsp&&!document.activeElement?.matches('#czItems [data-q]')){czEsp=false;renderAll()}},400));
$('czTabs').addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(b){czCat=b.dataset.cat;rCz()}});
$('czItems').addEventListener('input',e=>{const i=e.target.closest('[data-q]');if(!i)return;cz.qty[i.dataset.q]=i.value===''?null:+i.value;if(i.value==='')delete cz.qty[i.dataset.q];const row=i.closest('.it');const p=czFind(i.dataset.q);row.querySelector('.n').textContent=money2((+i.value||0)*pr(p));row.querySelector('.auto')?.remove();czSum();czTabs()});
$('czItems').addEventListener('click',e=>{
  const pz=e.target.closest('[data-pz]'),rm=e.target.closest('[data-rmx]');
  if(rm){cz.extra=cz.extra.filter(x=>x.id!==rm.dataset.rmx);delete cz.qty[rm.dataset.rmx];rCz();return}
  if(pz){const p=czFind(pz.dataset.pz);
    openForm('Cambiar precio',[{k:'_i',t:'html',h:`<p style="margin:0">${esc(p.nombre)}</p><p class="note">Precio de lista: <b>${money2(p.precio)}</b>. El cambio solo aplica a esta cotización.${isAdmin()&&!p.extra?' Para cambiarlo siempre, marca la casilla.':''}</p>`},{k:'precio',l:'Precio para esta cotización ($)',t:'number',req:1},...(isAdmin()&&!p.extra?[{k:'base',l:'Cambiar también el precio de lista en la base de productos',t:'check',w:1}]:[])],{precio:pr(p)},
      o=>{if(o.precio===''||o.precio<0){toast('Precio inválido');return false}
        if(o.base){if(!(o.precio>0)){toast('Precio inválido');return false}put('prods',p.id,{precio:o.precio},p.nombre.slice(0,40));delete cz.price[p.id]}else if(p.extra){const x=cz.extra.find(x=>x.id===p.id);x.precio=o.precio}else cz.price[p.id]=o.precio;
        rCz();toast('Precio actualizado')});return}
  if(e.target.closest('#czAdd')){
    openForm('Agregar otro concepto',[{k:'nombre',l:'Descripción (como aparece en la cotización)',t:'area',req:1},{k:'cat',l:'Pestaña',t:'select',o:CATS},{k:'precio',l:'Precio unitario ($)',t:'number',req:1},{k:'cant',l:'Cantidad',t:'number'},...(isAdmin()?[{k:'base',l:'Guardarlo también en la base de productos para otras cotizaciones',t:'check',w:1}]:[])],{cat:czCat,cant:1},
      o=>{if(!o.nombre||o.precio===''){toast('Falta descripción o precio');return false}
        let id;if(o.base){if(!(o.precio>0)){toast('Falta el precio');return false}id=put('prods',null,{cat:o.cat,nombre:o.nombre.toUpperCase(),precio:o.precio,unidad:'pieza',mult:0},o.nombre.slice(0,40))}else{id='x'+uid();cz.extra.push({id,cat:o.cat,nombre:o.nombre.toUpperCase(),precio:o.precio})}
        cz.qty[id]=+o.cant||1;czCat=o.cat;rCz();toast('Concepto agregado')})}
});
function czData(){const ls=czLines();return{cliente:$('czGen').checked?'Cliente general':$('czNom').value.trim()||'Cliente general',telefono:$('czGen').checked?'':$('czTel').value.trim(),direccion:$('czGen').checked?'':$('czDir').value.trim(),general:$('czGen').checked,vendedor:$('czVen').value,paneles:+$('czN').value||0,items:ls.map(({id,cat,nombre,precio,cant})=>({id,cat,nombre,precio,cant})),total:czTotal(ls)}}
/* si no se movieron los conceptos se respeta el total pactado (una venta pudo cerrarse en otra cantidad) */
function czTotal(ls){const q=cz?.id&&DB.cots[cz.id],s=r2(ls.reduce((s,l)=>s+l.precio*l.cant,0)),f=L=>JSON.stringify((L||[]).map(i=>[i.id,+i.precio,+i.cant]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))));return q&&f(q.items)===f(ls)?q.total:s}
$('czSave').onclick=()=>{const d=czData();if(!d.items.length){toast('Agrega al menos un concepto');return}
  const rebaj=d.items.filter(i=>DB.prods[i.id]&&i.precio<DB.prods[i.id].precio*0.9);
  if(!cz.id){let n=0;for(const q of Object.values(DB.cots)){const m=String(q.folio).match(/(\d+)$/);if(m)n=Math.max(n,+m[1])}d.folio='COT-'+String(n+1).padStart(4,'0');d.fecha=TODAY;d.estado='Enviada'}
  const old=cz.id&&DB.cots[cz.id],rid=put('cots',cz.id,d,d.cliente+' '+money(d.total));
  if(!rid){cz.id=null;$('czInfo').textContent='Esa cotización fue borrada. Si la necesitas, toca otra vez Guardar cotización y se guarda como nueva.';return}
  if(old?.estado==='Cerrada'&&!isGen()){$('czInfo').textContent='No se guardó: esa venta ya está cerrada y solo la cambia el administrador general.';return}
  cz.id=rid;
  if(rebaj.length&&!isGen())alerta('descuento',`${nm(me)} cotizó a ${d.cliente} con precios más de 10% abajo de lista: `+rebaj.map(i=>i.nombre.slice(0,40)+' a '+money(i.precio)+' (lista '+money(DB.prods[i.id].precio)+')').join('; ')+'.',cz.id,'cots');
  const qq=DB.cots[cz.id];$('czInfo').innerHTML=qq.estado==='Cerrada'?'Guardada. Esta cotización ya está vendida.':'Guardada como <b>'+esc(qq.folio)+'</b> a nombre de '+esc(nm(qq.vendedor))+'. Cuando el cliente acepte: <button type="button" class="pri sm" data-sell="'+esc(cz.id)+'">Registrar venta</button>';toast('Cotización guardada')};
$('bCzNew').onclick=()=>{newCz();rCz()};
const cotNotas=q=>[...(q.paneles?[`*PRODUCCIÓN PROMEDIO BIMESTRAL ESTIMADA DE ${Math.round(q.paneles*101.25).toLocaleString('es-MX')} kW`]:[]),'*TODOS NUESTROS PAQUETES INCLUYEN INSTALACIÓN Y TRÁMITE CON CFE CORRESPONDIENTES. TIEMPO ESTIMADO PARA ENTREGA DE DOCUMENTACIÓN ES DE 2 MESES','*PAGO EN EFECTIVO O TRANSFERENCIA: REQUERIMOS EL 50% A LA FIRMA DEL CONTRATO Y EL RESTANTE 50% EL DÍA DE LA INSTALACIÓN','*6 MSI CON TARJETAS BANCARIAS PARTICIPANTES','*VIGENCIA 15 DÍAS HÁBILES'];
const apoc=s=>s.replace(/VEINTIUNO$/,'VEINTIÚN').replace(/UNO$/,'UN');
const cotLetra=q=>{const c=Math.round((+q.total||0)*100),n=Math.floor(c/100);return'('+apoc(letras(n))+(n>=1e6&&n%1e6===0?' DE':'')+(n===1?' PESO ':' PESOS ')+String(c%100).padStart(2,'0')+'/100 M.N.)'};
const cotFecha=q=>'COLIMA, COL. A '+fechaLarga(q.fecha||TODAY).toUpperCase();
/* el PDF de una cotización: nombre del archivo, cómo se arma y a quién se manda */
const cotPdf=q=>({nombre:archivo('Cotizacion',/^COT/.test(q.folio||'')?q.folio:'',q.cliente),tel:q.general?'':q.telefono,texto:'Hola, le comparto su cotización de paneles solares por '+money2(q.total)+'. Vigencia 15 días hábiles.',
  hacer:()=>pdfCotizacion({fecha:cotFecha(q),folio:/^COT/.test(q.folio||'')?q.folio:'',cliente:q.general?'Cliente general':q.cliente+(q.telefono?' · Tel. '+q.telefono:''),direccion:q.general?'':q.direccion,
    filas:q.items.map(i=>[i.nombre,money2(i.precio),String(i.cant),money2(i.precio*i.cant)]),total:money2(q.total),letra:cotLetra(q),notas:cotNotas(q),atendio:nm(q.vendedor)})});
const verCot=q=>sheet('Cotización',cotSheet(q),cotPdf(q));
function cotSheet(q){const words=cotLetra(q);
  return`<div class="top"><div><div class="co"><img src="logo.png" alt="SICOL"></div><b>SERVICIOS INTEGRALES DE COLIMA</b></div><div style="text-align:right">${esc(cotFecha(q))}<br>${esc(q.folio||'')}</div></div>
  ${q.general?'<p><b>Cliente:</b> Cliente general</p>':`<p><b>Cliente:</b> ${esc(q.cliente)}${q.telefono?' · Tel. '+esc(q.telefono):''}${q.direccion?'<br><b>Dirección:</b> '+esc(q.direccion):''}</p>`}
  <h2>COTIZACIÓN DE PANELES SOLARES</h2>
  <table><thead><tr><th>CONCEPTO</th><th class="n">PRECIO</th><th class="n">CANTIDAD</th><th class="n">IMPORTE</th></tr></thead><tbody>${q.items.map(i=>`<tr><td>${esc(i.nombre)}</td><td class="n">${money2(i.precio)}</td><td class="n">${esc(i.cant)}</td><td class="n">${money2(i.precio*i.cant)}</td></tr>`).join('')}</tbody></table>
  <div class="tot">TOTAL: ${money2(q.total)}</div><p style="text-align:center;font-size:12px">${esc(words)}</p>
  <div class="nota"><b>NOTA:</b><br>${cotNotas(q).map(esc).join('<br>')}<br><br>Atendió: ${esc(nm(q.vendedor))}</div>`}
const czActual=()=>{const d=czData();if(!d.items.length){toast('Agrega al menos un concepto');return null}const g=cz.id&&DB.cots[cz.id];d.folio=g?g.folio:'(sin guardar)';d.fecha=g?g.fecha:TODAY;return d};
$('czPrev').onclick=()=>{const d=czActual();if(d)verCot(d)};
$('czWa').onclick=()=>{const d=czActual();if(d)enviarPdf(cotPdf(d))};
const ESTC={Enviada:'p-blue',Cerrada:'p-ok',Perdida:'p-red'};
function rCzList(){const rows=Object.entries(DB.cots).map(([id,q])=>({...q,id})).filter(sucOk).sort((a,b)=>b.fecha.localeCompare(a.fecha));
  $('lTab').innerHTML='<thead><tr><th>Folio</th><th>Fecha</th><th>Cliente</th><th>Vendedor</th><th class="n">Total</th><th>Estado</th><th></th></tr></thead><tbody>'+rows.map(q=>`<tr><td>${esc(q.folio)}</td><td>${fmtS(q.fecha)}</td><td>${esc(q.cliente)}</td><td>${esc(nm(q.vendedor))}</td><td class="n">${money(q.total)}</td><td><select data-st="${esc(q.id)}" aria-label="Estado" style="min-height:36px;border:1px solid var(--line);border-radius:8px;background:var(--bg)">${['Enviada','Cerrada','Perdida'].map(s=>`<option${s===q.estado?' selected':''}>${s}</option>`).join('')}</select></td><td><button type="button" class="sm" data-open="${esc(q.id)}">Abrir</button> <button type="button" class="sm" data-pv="${esc(q.id)}">Ver</button>${gin('cots',q.id)}</td></tr>`).join('')+'</tbody>'}
$('bCzList').onclick=()=>{rCzList();$('ldlg').showModal()};$('lX').onclick=()=>$('ldlg').close();
$('lTab').addEventListener('change',e=>{const s=e.target.closest('[data-st]');if(!s)return;const q=DB.cots[s.dataset.st];if(s.value==='Cerrada'&&q.estado!=='Cerrada'){s.value=q.estado;$('ldlg').close();openVenta(s.dataset.st);return}put('cots',s.dataset.st,{estado:s.value,cerradaEn:s.value==='Cerrada'?(q.cerradaEn||TODAY):''},q.folio+' '+q.cliente,s.value==='Perdida'?'perder':'editar');rCzList();toast('Estado cambiado')});
$('lTab').addEventListener('click',e=>{const o=e.target.closest('[data-open]'),p=e.target.closest('[data-pv]');
  if(p)verCot(DB.cots[p.dataset.pv]);
  if(o)abrirCz(o.dataset.open)});
function abrirCz(id){const q=DB.cots[id];cz={id,qty:{},price:{},extra:[],ven:q.vendedor};for(const i of q.items){const p=DB.prods[i.id];if(p){if(i.precio!==p.precio)cz.price[i.id]=i.precio}else cz.extra.push({id:i.id,cat:i.cat||'Adicionales',nombre:i.nombre,precio:i.precio});cz.qty[i.id]=i.cant}
    /* lo que va por panel o por kit sigue automático si no se había cambiado a mano */
    for(const p of prods()){const c=cz.qty[p.id]??0;if(autoQty(p,q.paneles||0)===c)delete cz.qty[p.id];else cz.qty[p.id]=c}
    $('czGen').checked=!!q.general;$('czNom').value=q.general?'':q.cliente;$('czTel').value=q.telefono||'';$('czDir').value=q.direccion||'';$('czN').value=q.paneles||'';$('ldlg').close();rCz();$('czInfo').textContent='Editando '+q.folio}
function fechaLarga(s){const d=parse(s);return d.getDate()+' de '+MESL[d.getMonth()]+' del '+d.getFullYear()}
function letras(n){n=Math.floor(n);if(n===0)return'CERO';
  const U=['','UNO','DOS','TRES','CUATRO','CINCO','SEIS','SIETE','OCHO','NUEVE','DIEZ','ONCE','DOCE','TRECE','CATORCE','QUINCE','DIECISÉIS','DIECISIETE','DIECIOCHO','DIECINUEVE','VEINTE','VEINTIUNO','VEINTIDÓS','VEINTITRÉS','VEINTICUATRO','VEINTICINCO','VEINTISÉIS','VEINTISIETE','VEINTIOCHO','VEINTINUEVE'];
  const D=['','','','TREINTA','CUARENTA','CINCUENTA','SESENTA','SETENTA','OCHENTA','NOVENTA'];const C=['','CIENTO','DOSCIENTOS','TRESCIENTOS','CUATROCIENTOS','QUINIENTOS','SEISCIENTOS','SETECIENTOS','OCHOCIENTOS','NOVECIENTOS'];
  const t99=x=>x<30?U[x]:D[Math.floor(x/10)]+(x%10?' Y '+U[x%10]:'');
  const t999=x=>x===100?'CIEN':(C[Math.floor(x/100)]+(x%100?' '+t99(x%100):'')).trim();
  const mill=Math.floor(n/1e6),miles=Math.floor(n%1e6/1000),r=n%1000;let s='';
  if(mill)s+=(mill===1?'UN MILLÓN':apoc(t999(mill))+' MILLONES')+' ';
  if(miles)s+=(miles===1?'MIL':apoc(t999(miles))+' MIL')+' ';
  if(r)s+=t999(r);return s.trim()}

/* ===================== VENTAS ===================== */
$('vMes').value=ym(new Date());
function rVen(){const mes=$('vMes').value||ym(new Date());if(mes<=CORTE().slice(0,7))loadOld();const all=Object.entries(DB.cots).map(([id,q])=>({...q,id})).filter(sucOk);
  const cerr=all.filter(q=>q.estado==='Cerrada'&&(q.cerradaEn||q.fecha).slice(0,7)===mes),cot=all.filter(q=>q.fecha.slice(0,7)===mes);
  const tot=cerr.reduce((s,q)=>s+q.total,0);
  $('vK').innerHTML=`<div class="kpi g"><span>Ventas cerradas de ${MESL[+mes.slice(5)-1]}</span><b>${money(tot)}</b></div><div class="kpi"><span>Número de ventas</span><b>${cerr.length}</b></div><div class="kpi"><span>Cotizaciones hechas</span><b>${cot.length}</b></div><div class="kpi"><span>Cierre (cerradas / cotizadas)</span><b>${cot.length?Math.round(cot.filter(q=>q.estado==='Cerrada').length/cot.length*100):0}%</b></div><div class="kpi"><span>Paneles vendidos</span><b>${cerr.reduce((s,q)=>s+(q.paneles||0),0)}</b></div>`;
  const bv={};for(const q of cerr){bv[q.vendedor]=bv[q.vendedor]||[0,0];bv[q.vendedor][0]+=q.total;bv[q.vendedor][1]++}
  const mx=Math.max(1,...Object.values(bv).map(x=>x[0]));
  $('vVen').innerHTML=Object.entries(bv).sort((a,b)=>b[1][0]-a[1][0]).map(([v,[t,n]],i)=>`<div class="hbar"><span>${i===0?'🏆 ':''}${esc(nm(v))}</span><i style="width:${t/mx*100}%"></i><b>${money(t)} · ${n}</b></div>`).join('')||'<p class="note">Sin ventas cerradas este mes.</p>';
  const mm=monthsBack(6),vals=mm.map(k=>all.filter(q=>q.estado==='Cerrada'&&(q.cerradaEn||q.fecha).slice(0,7)===k).reduce((s,q)=>s+q.total,0)),m2=Math.max(1,...vals);
  $('vChart').innerHTML=mm.map((k,i)=>`<div><b>${money(Math.round(vals[i]/1000))}k</b><div class="bars"><i style="height:${vals[i]/m2*100}%;width:min(34px,60%)"></i></div>${MES[+k.slice(5)-1]}</div>`).join('');
  const pend=all.filter(q=>q.estado==='Enviada').sort((a,b)=>b.fecha.localeCompare(a.fecha));
  $('vPend').innerHTML='<thead><tr><th>Folio</th><th>Fecha</th><th>Cliente</th><th>Cotizó</th><th>Días</th><th class="n">Total</th><th></th></tr></thead><tbody>'+(pend.map(q=>`<tr><td>${esc(q.folio)}</td><td>${fmtS(q.fecha)}</td><td><b>${esc(q.cliente)}</b></td><td>${esc(nm(q.vendedor))}</td><td><span class="pill ${diasDe(q.fecha)>15?'p-red':'p-amb'}">${dias(diasDe(q.fecha))}</span></td><td class="n">${money(q.total)}</td><td><button type="button" class="sm pri" data-sell="${esc(q.id)}">Registrar venta</button> <button type="button" class="sm" data-pv="${esc(q.id)}">Ver</button> <button type="button" class="sm danger" data-lost="${esc(q.id)}">Perdida</button>${gin('cots',q.id)}</td></tr>`).join('')||'<tr><td colspan="7" class="empty">No hay cotizaciones pendientes.</td></tr>')+'</tbody>';
  $('vTab').innerHTML='<thead><tr><th>Folio</th><th>Fecha</th><th>Cliente</th><th>Vendedor</th><th>Paneles</th><th class="n">Total</th><th>Estado</th>'+gth()+'</tr></thead><tbody>'+(cot.sort((a,b)=>b.fecha.localeCompare(a.fecha)).map(q=>`<tr><td>${esc(q.folio)}</td><td>${fmtS(q.fecha)}</td><td>${esc(q.cliente)}</td><td>${esc(nm(q.vendedor))}</td><td>${esc(q.paneles||'')}</td><td class="n">${money(q.total)}</td><td><span class="pill ${ESTC[q.estado]||''}">${esc(q.estado)}</span></td>${gtd('cots',q.id)}</tr>`).join('')||'<tr><td colspan="8" class="empty">Sin cotizaciones este mes.</td></tr>')+'</tbody>'}
$('vMes').addEventListener('change',rVen);
document.addEventListener('click',e=>{const b=e.target.closest('[data-sell]');if(b){openVenta(b.dataset.sell);return}
  const l=e.target.closest('[data-lost]');if(l){const q=DB.cots[l.dataset.lost];put('cots',l.dataset.lost,{estado:'Perdida'},q.folio+' '+q.cliente,'perder');toast(q.folio+' marcada como perdida');return}
  const v=e.target.closest('#t-ventas [data-pv]');if(v)verCot(DB.cots[v.dataset.pv])});
function openVenta(qid){const q=DB.cots[qid];if(!q)return;
  const ini=Math.round(q.total/2);const nx=parse(TODAY);nx.setDate(nx.getDate()+7);if(!nx.getDay())nx.setDate(nx.getDate()+1);
  openForm('Registrar venta · '+q.folio,[
    {k:'_i',t:'html',h:`<p style="margin:0"><b>${esc(q.cliente)}</b> · ${q.paneles?esc(q.paneles)+' paneles · ':''}cotizado en ${money2(q.total)} por ${esc(nm(q.vendedor))}</p>`},
    {k:'vendedor',l:'¿Quién vendió?',t:'select',o:team().map(([k,u])=>[k,u.n])},
    {k:'fecha',l:'Fecha de la venta',t:'date',req:1},
    {k:'total',l:'Monto final de la venta ($)',t:'number',req:1},
    {k:'anticipo',l:'Anticipo recibido ($)',t:'number'},
    {k:'metodo',l:'Método de pago del anticipo',t:'select',o:METS},
    {k:'_h',t:'html',h:'<h3 class="sub" style="margin:6px 0 0">Instalación</h3>'},
    {k:'cita',l:'Crear la cita de instalación en la Agenda',t:'check',w:1},
    {k:'fechaInst',l:'Fecha tentativa',t:'date'},{k:'hora',l:'Hora',t:'time'},
    {k:'tecnicos',l:'Técnicos',w:1,list:'dl_tec'},
    {k:'cfe',l:'Abrir el registro en Trámites CFE',t:'check',w:1}],
    {vendedor:q.vendedor,fecha:TODAY,total:q.total,anticipo:ini,metodo:'Transferencia',cita:true,fechaInst:ymd(nx),hora:'09:00',tecnicos:'',cfe:true},
    o=>{if(!o.total){toast('Falta el monto');return false}
      if(o.cita&&!o.fechaInst){toast('Pon la fecha de instalación, o quita la marca de crear la cita');return false}
      if(o.cita&&V2&&!mOk){toast('Todavía se están cargando los datos. Intenta en unos segundos.');return false}
      const ant=+o.anticipo||0;
      put('cots',qid,{estado:'Cerrada',cerradaEn:o.fecha,vendedor:o.vendedor,total:o.total},q.folio+' '+q.cliente+' por '+money(o.total),'vender');
      if(ant>0)put('movs',null,{tipo:'ingreso',ref:qid,fecha:o.fecha,concepto:'Anticipo '+q.folio,cliente:q.cliente,monto:ant,metodo:o.metodo,finiquitado:ant>=o.total,suc:q.suc},q.cliente+' '+money(ant));
      const serv=(q.paneles?'Instalación de '+q.paneles+' paneles':'Instalación')+((q.items||[]).find(i=>/INVERSOR/.test(i.nombre))?' con '+(q.items.find(i=>/INVERSOR/.test(i.nombre)).nombre.match(/(MICRO)?INVERSOR[^,]*?\d+(\.\d+)?\s?KW/i)?.[0]||'inversor').toLowerCase():'');
      const cid=o.cita&&put('citas',null,{fecha:o.fechaInst,hora:o.hora||'09:00',tipo:'Instalación',estado:'Pendiente',folio:nextFolio(),cliente:q.cliente,telefono:q.telefono||'',domicilio:q.direccion||'',servicio:serv,costo:o.total,anticipo:ant||'',finiquito:'',tecnicos:o.tecnicos,notas:'Venta '+q.folio+' (vendió '+nm(o.vendedor)+')',ev:[],fotos:[],cot:qid,suc:q.suc},q.cliente);
      if(o.cfe)put('cfe',null,{cliente:q.cliente,ubic:q.direccion||'',proyecto:(q.paneles?q.paneles+' PS':'')+' · '+q.folio,inst:'Pendiente de instalar',fechaInst:o.fechaInst||'',pend:'',etapa:'',estatus:'Pendiente de trámite',fechaEnc:'',cot:qid,suc:q.suc},q.cliente);
      if(cid)week=monday(parse(o.fechaInst)); /* la Agenda se abre en la semana de la instalación */
      $('czInfo').textContent='';toast('Venta registrada a nombre de '+nm(o.vendedor)+(ant?'. Anticipo en Ingresos':'')+(cid?'. Cita en la Agenda: '+fmtD(o.fechaInst)+' a las '+(o.hora||'09:00'):'')+'.')});
}
$('t-ventas').querySelector('.bar').insertAdjacentHTML('beforeend','');

/* ===================== STOCK ===================== */
function rStock(){$('bEnt').hidden=!isGen();const q=$('sQ').value.trim().toLowerCase();const mv=Object.entries(DB.stock).map(([id,s])=>({...s,id})).filter(sucOk);
  const by={};for(const m of mv){const b=by[m.prod]=by[m.prod]||{ent:0,sal:0,le:'',ls:'',lp:''};if(m.tipo==='entrada'){b.ent+=m.cant;if(m.fecha>b.le)b.le=m.fecha}else{b.sal+=m.cant;if(m.fecha>b.ls){b.ls=m.fecha;b.lp=m.persona}}}
  const rows=Object.entries(by).map(([p,b])=>({p,n:DB.prods[p]?.nombre||p,...b,tot:b.ent-b.sal})).filter(r=>r.n.toLowerCase().includes(q)).sort((a,b)=>a.n.localeCompare(b.n));
  $('sTab').innerHTML='<thead><tr><th>Producto</th><th class="n">Entradas</th><th class="n">Salidas</th><th class="n">Total actual</th><th>Última entrada</th><th>Última salida</th><th>Entregado a</th></tr></thead><tbody>'+(rows.map(r=>`<tr><td>${esc(r.n)}</td><td class="n">${r.ent}</td><td class="n">${r.sal}</td><td class="n"><b style="color:${r.tot<=2?'var(--hot)':'inherit'}">${r.tot}</b>${r.tot<=2?' <span class="pill p-red">Bajo</span>':''}</td><td>${fmtS(r.le)}</td><td>${fmtS(r.ls)}</td><td>${esc(r.lp)}</td></tr>`).join('')||'<tr><td colspan="7" class="empty">Sin productos.</td></tr>')+'</tbody>';
  $('sMov').innerHTML='<thead><tr><th>Fecha</th><th>Movimiento</th><th>Producto</th><th class="n">Cantidad</th><th>Persona</th><th>Registró</th>'+gth()+'</tr></thead><tbody>'+mv.filter(m=>(DB.prods[m.prod]?.nombre||'').toLowerCase().includes(q)).sort((a,b)=>b.fecha.localeCompare(a.fecha)).map(m=>`<tr class="click" data-sm="${esc(m.id)}"><td>${fmtS(m.fecha)}</td><td><span class="pill ${m.tipo==='entrada'?'p-ok':'p-amb'}">${m.tipo==='entrada'?'Entrada':'Salida'}</span></td><td>${esc(DB.prods[m.prod]?.nombre||m.prod)}</td><td class="n">${esc(m.cant)}</td><td>${esc(m.persona)}</td><td>${esc(nm(m.by))}</td>${gtd('stock',m.id)}</tr>`).join('')+'</tbody>'}
function openStock(id,tipo){if(!id&&tipo==='entrada'&&!isGen()){toast('Las entradas de stock solo las registra el administrador general.');return}const s=id?DB.stock[id]:{tipo,fecha:TODAY,cant:1,prod:Object.keys(DB.prods)[0]};tipo=s.tipo;
  openForm(tipo==='entrada'?'Entrada de material':'Salida de material',[{k:'prod',l:'Producto',t:'select',w:1,o:prods().map(p=>[p.id,p.nombre])},{k:'cant',l:'Cantidad',t:'number',req:1},{k:'fecha',l:tipo==='entrada'?'Fecha de entrada':'Fecha de salida',t:'date',req:1},{k:'persona',l:tipo==='entrada'?'Proveedor / quién lo recibió':'Persona a quien se entrega',w:1,req:1},...(tipo==='salida'?[{k:'folio',l:'Folio de la cita donde se usa',list:'dl_fol'},{k:'_f',t:'html',h:`<datalist id="dl_fol">${Object.values(DB.citas).filter(c=>c.folio&&c.fecha>=ymd(new Date(Date.now()-30*864e5))).map(c=>`<option value="${esc(c.folio)}">${esc(c.cliente)}</option>`).join('')}</datalist>`}]:[]),{k:'notas',l:'Notas',t:'area'}],s,
    o=>{if(!o.cant||o.cant<0){toast('Cantidad inválida');return false}o.tipo=tipo;
      let sin=false;if(!id&&tipo==='salida'&&!isGen()){const okF=o.folio&&Object.values(DB.citas).some(c=>c.folio===o.folio.trim());sin=!okF}
      const nid=put('stock',id,o,(tipo==='entrada'?'Entrada ':'Salida ')+o.cant+' × '+(DB.prods[o.prod]?.nombre||'').slice(0,30));if(sin)alerta('stock',`${nm(me)} sacó ${o.cant} × ${(DB.prods[o.prod]?.nombre||'').slice(0,40)} para ${o.persona} sin ligarlo a una cita.`,nid,'stock');
      const hay=Object.values(DB.stock).filter(x=>x.prod===o.prod).reduce((t,x)=>t+(x.tipo==='entrada'?1:-1)*x.cant,0);toast(tipo==='salida'&&hay<0?'Movimiento guardado. Ojo: con esta salida quedan '+hay+' en el sistema. Revisa la cantidad o si falta registrar una entrada.':'Movimiento guardado')},id?()=>del('stock',id,'Movimiento de stock'):null)}
$('bEnt').onclick=()=>openStock(null,'entrada');$('bSal').onclick=()=>openStock(null,'salida');$('sQ').addEventListener('input',rStock);
$('sMov').addEventListener('click',e=>{const r=e.target.closest('[data-sm]');if(r)openStock(r.dataset.sm)});

/* ===================== DEUDORES ===================== */
/* al entrar solo se cargan 13 meses; lo más viejo se trae cuando se necesita */
let OLD='';const CORTE=()=>ymd(new Date(Date.now()-400*864e5));
async function loadOld(){if(OLD||!isAdmin())return;OLD='cargando';const yo=me;
  try{for(const c of['cots','movs']){const q=await getDocsFromServer(query(collection(fs,c),where('fecha','<',CORTE())));if(me!==yo)return;q.forEach(d=>{DB[c][d.id]=d.data()})}OLD='listo'}
  catch(e){console.error('viejos',e);OLD='error'}persist()}
/* todo lo pagado de una venta, sin importar en qué sucursal se haya registrado */
function pagado(id){const q=DB.cots[id];return q?r2(Object.values(DB.movs).filter(m=>m.tipo==='ingreso'&&(m.ref===id||(!m.ref&&m.concepto?.includes(q.folio)))).reduce((s,m)=>s+m.monto,0)):0}
const finiq=m=>m.finiquitado||!!(m.ref&&DB.cots[m.ref]?.estado==='Cerrada'&&DB.cots[m.ref].total-pagado(m.ref)<=0.5);
function rDeu(){loadOld();$('dOld').textContent=OLD==='cargando'?'Cargando ventas de hace más de 13 meses…':OLD==='error'?'No se pudieron cargar las ventas de hace más de 13 meses: revisa tu internet y vuelve a entrar a esta pestaña.':'';const ven=Object.entries(DB.cots).map(([id,q])=>({...q,id})).filter(q=>q.estado==='Cerrada'&&sucOk(q));
  const rows=ven.map(q=>{const pag=pagado(q.id);return{...q,pag,saldo:r2(q.total-pag),dias:diasDe(q.cerradaEn||q.fecha)}}).filter(r=>r.saldo>0.5).sort((a,b)=>b.saldo-a.saldo);
  const tot=rows.reduce((s,r)=>s+r.saldo,0);
  $('dK').innerHTML=`<div class="kpi r"><span>Total por cobrar</span><b>${money(tot)}</b></div><div class="kpi"><span>Clientes con saldo</span><b>${rows.length}</b></div><div class="kpi"><span>Con más de 30 días</span><b>${rows.filter(r=>r.dias>30).length}</b></div>`;
  $('dTab').innerHTML='<thead><tr><th>Cliente</th><th>Venta</th><th>Teléfono</th><th class="n">Total</th><th class="n">Pagado</th><th class="n">Saldo</th><th>Días</th><th></th></tr></thead><tbody>'+(rows.map(r=>{const tel=String(r.telefono||'').replace(/\D/g,'');return`<tr><td><b>${esc(r.cliente)}</b></td><td>${esc(r.folio)} · ${fmtS(r.cerradaEn||r.fecha)}</td><td>${esc(r.telefono||'')}</td><td class="n">${money(r.total)}</td><td class="n">${money(r.pag)}</td><td class="n" style="color:var(--hot);font-weight:600">${money(r.saldo)}</td><td><span class="pill ${r.dias>30?'p-red':'p-amb'}">${dias(r.dias)}</span></td><td><button type="button" class="sm pri" data-pay="${esc(r.id)}">Registrar pago</button>${tel.length>=10?` <a class="sm" style="color:var(--blue2);font-weight:600;font-size:13px" href="https://wa.me/${tel.length===10?'52'+tel:tel}?text=${encodeURIComponent('Hola '+r.cliente.split(' ')[0]+', le recordamos su saldo pendiente de '+money(r.saldo)+'. Gracias.')}" target="_blank" rel="noopener">Recordar</a>`:''}${gin('cots',r.id)}</td></tr>`}).join('')||'<tr><td colspan="8" class="empty">Nadie debe. 🎉</td></tr>')+'</tbody>'}
$('dTab').addEventListener('click',e=>{const b=e.target.closest('[data-pay]');if(!b)return;const q=DB.cots[b.dataset.pay];const pag=pagado(b.dataset.pay);
  openMov(null,'ingreso',{ref:b.dataset.pay,cliente:q.cliente,concepto:'Pago '+q.folio,monto:r2(q.total-pag),finiquitado:true,suc:q.suc})});

/* ===================== CFE ===================== */
const EST=['Pendiente de trámite','Pendiente de encender','Encendido','Finalizado'];const ESTP={'Pendiente de trámite':'p-red','Pendiente de encender':'p-amb','Encendido':'p-blue','Finalizado':'p-ok'};
let cFil='';
function rCfe(){const q=$('cQ').value.trim().toLowerCase();const all=Object.entries(DB.cfe).map(([id,c])=>({...c,id})).filter(sucOk);
  $('cChips').innerHTML=[['','Todos',all.length],...EST.map(e=>[e,e,all.filter(c=>c.estatus===e).length])].map(([k,l,n])=>`<button type="button" data-cf="${esc(k)}" aria-pressed="${cFil===k}">${l} (${n})</button>`).join('');
  const pend=all.filter(c=>c.estatus.startsWith('Pendiente')),dem=pend.filter(c=>c.fechaInst&&c.fechaInst<=TODAY).map(c=>daysBetween(c.fechaInst,TODAY));const enc=all.filter(c=>c.fechaEnc&&c.fechaInst).map(c=>daysBetween(c.fechaInst,c.fechaEnc));
  $('cK').innerHTML=`<div class="kpi r"><span>Pendientes</span><b>${pend.length}</b></div><div class="kpi"><span>Días promedio esperando (pendientes)</span><b>${dem.length?Math.round(dem.reduce((a,b)=>a+b,0)/dem.length):0}</b></div><div class="kpi"><span>El más atrasado</span><b>${dem.length?Math.max(...dem):0} días</b></div><div class="kpi g"><span>Días promedio de instalación a encendido</span><b>${enc.length?Math.round(enc.reduce((a,b)=>a+b,0)/enc.length):0}</b></div>`;
  const rows=all.filter(c=>(!cFil||c.estatus===cFil)&&(c.cliente+' '+c.etapa+' '+c.ubic+' '+c.proyecto).toLowerCase().includes(q)).sort((a,b)=>(a.fechaInst||'').localeCompare(b.fechaInst||''));
  $('cTab').innerHTML='<thead><tr><th>Cliente</th><th>Ubicación</th><th>Proyecto</th><th>Instalación</th><th>Días</th><th>Pendiente por hacer</th><th>Etapa del trámite</th><th>Estatus</th>'+gth()+'</tr></thead><tbody>'+(rows.map(c=>{const dd=c.fechaInst?daysBetween(c.fechaInst,c.fechaEnc||TODAY):'';return`<tr class="click" data-cfe="${esc(c.id)}"><td><b>${esc(c.cliente)}</b></td><td>${esc(c.ubic)}</td><td>${esc(c.proyecto)}</td><td>${fmtS(c.fechaInst)}<br><span class="note" style="margin:0">${esc(c.inst)}</span></td><td><span class="pill ${c.fechaEnc?'p-ok':dd>45?'p-red':dd>20?'p-amb':''}">${dd===''?'—':dias(dd)}</span></td><td>${esc(c.pend)}</td><td>${esc(c.etapa)}</td><td><select data-ce="${esc(c.id)}" aria-label="Estatus" style="min-height:40px;border:1px solid var(--line);border-radius:8px;background:var(--bg)">${EST.map(e=>`<option${e===c.estatus?' selected':''}>${e}</option>`).join('')}</select></td>${gtd('cfe',c.id)}</tr>`}).join('')||'<tr><td colspan="9" class="empty">Sin resultados.</td></tr>')+'</tbody>'}
$('cChips').addEventListener('click',e=>{const b=e.target.closest('[data-cf]');if(b){cFil=b.dataset.cf;rCfe()}});$('cQ').addEventListener('input',rCfe);
$('cTab').addEventListener('change',e=>{const s=e.target.closest('[data-ce]');if(!s)return;const c=DB.cfe[s.dataset.ce];const o={estatus:s.value};if((s.value==='Encendido'||s.value==='Finalizado')&&!c.fechaEnc)o.fechaEnc=TODAY;if(s.value.startsWith('Pendiente')&&c.fechaEnc)o.fechaEnc='';put('cfe',s.dataset.ce,o,c.cliente);toast(c.cliente+': '+s.value)});
$('cTab').addEventListener('click',e=>{if(e.target.closest('select'))return;const r=e.target.closest('[data-cfe]');if(r)openCfe(r.dataset.cfe)});
function openCfe(id){const c=id?DB.cfe[id]:{estatus:'Pendiente de trámite',fechaInst:TODAY};
  openForm(id?c.cliente:'Nueva instalación',[{k:'cliente',l:'Cliente',w:1,req:1},{k:'ubic',l:'Ubicación'},{k:'proyecto',l:'Proyecto (paneles + inversor)'},{k:'fechaInst',l:'Fecha de instalación',t:'date'},{k:'inst',l:'Cómo quedó la instalación'},{k:'pend',l:'Pendiente por hacer',t:'area'},{k:'etapa',l:'Etapa del trámite ante CFE (folio, cita, UVI…)',t:'area'},{k:'estatus',l:'Estatus',t:'select',o:EST},{k:'fechaEnc',l:'Fecha de encendido',t:'date'}],c,
    o=>{if(!o.cliente){toast('Falta el cliente');return false}put('cfe',id,solo(o,c,id),o.cliente);toast('Guardado')},id&&isAdmin()?()=>del('cfe',id,c.cliente):null)}
$('bCfe').onclick=()=>openCfe(null);

/* ===================== PRODUCTOS ===================== */
function rProd(){$('pTab').innerHTML='<thead><tr><th>Categoría</th><th>Producto</th><th>Se cobra</th><th class="n">Precio</th>'+gth()+'</tr></thead><tbody>'+CATS.flatMap(cat=>prods().filter(p=>p.cat===cat).map(p=>`<tr class="click" data-pr="${esc(p.id)}"><td>${esc(p.cat)}</td><td>${esc(p.nombre)}</td><td>${p.unidad==='panel'?'Por panel':p.unidad==='kit'?'Por kit de '+(p.mult||16)+' paneles':'Por pieza'}</td><td class="n">${money2(p.precio)}</td>${gtd('prods',p.id)}</tr>`)).join('')+'</tbody>'}
function openProd(id){const p=id?DB.prods[id]:{cat:'Adicionales',unidad:'pieza',precio:0,mult:''};
  openForm(id?'Editar producto':'Nuevo producto',[{k:'cat',l:'Categoría',t:'select',o:CATS},{k:'precio',l:'Precio ($)',t:'number',req:1},{k:'nombre',l:'Descripción (como aparece en la cotización)',t:'area'},{k:'unidad',l:'Cómo se calcula la cantidad',t:'select',o:[['pieza','Por pieza (se escribe a mano)'],['panel','Por panel (cantidad = paneles × multiplicador)'],['kit','Por kit (1 kit cada N paneles)']]},{k:'mult',l:'Multiplicador o paneles por kit',t:'number'}],p,
    o=>{if(!o.nombre){toast('Falta la descripción');return false}if(o.unidad==='pieza')o.mult=0;if(o.unidad==='panel'&&!o.mult)o.mult=1;if(!(o.precio>0)){toast('Falta el precio');return false}if(o.unidad==='kit'&&!o.mult)o.mult=16;if(put('prods',id,solo(o,p,id),o.nombre.slice(0,40)))toast('Producto guardado')},id?()=>del('prods',id,p.nombre.slice(0,40)):null)}
$('bProd').onclick=()=>openProd(null);$('pTab').addEventListener('click',e=>{const r=e.target.closest('[data-pr]');if(r)openProd(r.dataset.pr)});

/* ---------- hoja imprimible ---------- */
let pdfDe=null;
function sheet(title,html,pdf){pdfDe=pdf;$('pTitle').textContent=title;$('pBody').innerHTML=`<div class="sheet">${html}</div>`;$('pMsg').textContent='';$('pdlg').showModal();cargarPdf().catch(()=>{})}
function archivo(...p){return p.filter(Boolean).join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,80)+'.pdf'}
/* los avisos salen también dentro de la vista previa, porque la ventana tapa el aviso de abajo */
const avisoPdf=m=>{toast(m);if($('pdlg').open)$('pMsg').textContent=m};
function bajarArchivo(blob,nombre){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nombre;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
async function armarPdf(p){try{return await p.hacer()}catch(e){console.error('pdf',e);avisoPdf('No se pudo armar el PDF. Revisa tu conexión e intenta otra vez.');return null}}
async function bajarPdf(p){const b=await armarPdf(p);if(!b)return;bajarArchivo(b,p.nombre);avisoPdf('PDF descargado: '+p.nombre)}
/* en teléfono se abre el menú de compartir con el PDF adjunto; en computadora WhatsApp no deja adjuntarlo solo: se descarga y se abre el chat */
async function enviarPdf(p){const b=await armarPdf(p);if(!b)return;const f=new File([b],p.nombre,{type:'application/pdf'});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f],text:p.texto});return}catch(e){if(e.name==='AbortError')return;console.error('compartir',e)}}
  bajarArchivo(b,p.nombre);const tel=String(p.tel||'').replace(/\D/g,'');
  window.open('https://wa.me/'+(tel.length>=10?(tel.length===10?'52'+tel:tel):'')+'?text='+encodeURIComponent(p.texto),'_blank','noopener');
  avisoPdf('El PDF se descargó como '+p.nombre+'. Arrástralo al chat de WhatsApp para mandarlo.')}
$('pPdf').onclick=()=>bajarPdf(pdfDe);$('pSend').onclick=()=>enviarPdf(pdfDe);
$('pX').onclick=()=>$('pdlg').close();
$('pPrint').onclick=()=>{$('printArea').innerHTML=$('pBody').innerHTML;window.print()};


/* ===================== MANTENIMIENTO (bitácora) ===================== */
const EQF={'Paneles solares':6,'Clima (minisplit)':6,'Bomba de calor':12,'Otro':12};
const addMonths=(s,n)=>{const d=parse(s);const day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+(+n||0));d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return ymd(d)};
const detectEq=t=>/clima|minisplit|mini split|aire/i.test(t)?'Clima (minisplit)':/bomba/i.test(t)?'Bomba de calor':/panel|fotovolt|inversor|solar/i.test(t)?'Paneles solares':'Otro';
function sampleEquipos(){const E={};const t=Date.now();
  const L=[['Laura Méndez Torres','312 555 0101','Av. Las Palmas #120, Col. Centro','Paneles solares','6 paneles con inversor 3.6 kW',-170],
   ['Víctor Salinas','312 555 0130','Colima','Paneles solares','14 paneles con inversor 8 kW',-200],
   ['Sonia Ramírez','314 555 0131','Manzanillo','Clima (minisplit)','2 minisplits inverter 1.5 ton',-176],
   ['Iliana Vázquez','312 555 0132','Colima','Paneles solares','10 paneles con inversor 5 kW',-150],
   ['Hotel Brisas del Mar','314 555 0133','Manzanillo','Bomba de calor','Bomba de calor para alberca 25 kW',-340],
   ['Rosa Elena Pinto','312 555 0134','Villa de Álvarez','Clima (minisplit)','Minisplit 1 ton',-60],
   ['Alma Mendívil','315 555 0135','Melaque, Jal.','Paneles solares','12 paneles con inversor 6 kW',-120],
   ['Gimnasio Fuerza','312 555 0136','Colima','Bomba de calor','Bomba de calor para regaderas',-30]];
  L.forEach(([cliente,telefono,domicilio,equipo,descripcion,dd],i)=>{const f=ymd(new Date(t+dd*86400000));const fr=EQF[equipo];
    E['e'+i]={cliente,telefono,domicilio,equipo,descripcion,fechaInst:f,frecuencia:fr,ultimo:f,proximo:addMonths(f,fr),servicios:[{fecha:f,tipo:'Instalación',nota:descripcion,by:'u-antonio'}],avisadoPara:'',avisado:'',suc:/Manzanillo|Melaque/.test(domicilio)?'Manzanillo':'Colima',by:'u-antonio',at:t}});
  return E}

function eqFromCita(cid,quiet){const c=DB.citas[cid];if(!c||(quiet&&c.sinBit))return;
  if(DB.equipos['eq-'+cid]||Object.values(DB.equipos).some(e=>e.citaRef===cid))return;
  const equipo=c.equipo||detectEq((c.servicio||'')+' '+(c.notas||''));const fr=EQF[equipo]||12;
  put('equipos','eq-'+cid,{cliente:c.cliente,telefono:c.telefono||'',domicilio:c.domicilio||'',equipo,descripcion:c.servicio||'',fechaInst:c.fecha,frecuencia:fr,ultimo:c.fecha,proximo:addMonths(c.fecha,fr),servicios:[{fecha:c.fecha,tipo:'Instalación',nota:c.servicio||'',by:me}],avisadoPara:'',avisado:'',citaRef:cid,suc:c.suc},c.cliente+' · '+equipo,'crear',quiet);
  if(!quiet)setTimeout(()=>toast('Instalación terminada y agregada a la bitácora. Próximo mantenimiento: '+fmtD(addMonths(c.fecha,fr))),80)}
function servDone(eid,fecha,tipo,nota,cid,quiet){const e=DB.equipos[eid];if(!e)return;if(cid&&(e.servicios||[]).some(x=>x.cita===cid))return;
  put('equipos',eid,{ultimo:fecha,proximo:addMonths(fecha,e.frecuencia),servicios:[...(e.servicios||[]),{fecha,tipo,nota,by:me,...(cid?{cita:cid}:{})}],avisadoPara:''},e.cliente+' · '+e.equipo,'servicio',quiet);
  if(!quiet)setTimeout(()=>toast('Servicio registrado en la bitácora. Próximo: '+fmtD(addMonths(fecha,e.frecuencia))),80)}
const eqSt=e=>{const d=daysBetween(TODAY,e.proximo);return d<0?['Vencido','p-red',d]:d<=30?['Próximo','p-amb',d]:['Al día','p-ok',d]};
function waMsg(e){const tel=String(e.telefono||'').replace(/\D/g,'');if(tel.length<10)return'';
  const txt='Hola '+e.cliente.split(' ')[0]+', le saluda SICOL. A su '+e.equipo.toLowerCase().replace(' (minisplit)','')+' ('+e.descripcion+') instalado el '+fechaLarga(e.fechaInst)+' le toca su mantenimiento '+(daysBetween(TODAY,e.proximo)<0?'desde el '+fechaLarga(e.proximo):'el '+fechaLarga(e.proximo))+'. Le recomendamos hacerlo cada '+e.frecuencia+' meses para que siga rindiendo y conserve su garantía. ¿Le agendamos una visita?';
  return'https://wa.me/'+(tel.length===10?'52'+tel:tel)+'?text='+encodeURIComponent(txt)}
let mFil='';
function rMant(){const q=$('mQ').value.trim().toLowerCase();const all=Object.entries(DB.equipos).map(([id,e])=>({...e,id})).filter(sucOk);
  const st=all.map(e=>eqSt(e));
  $('mK').innerHTML=`<div class="kpi r"><span>Mantenimientos vencidos</span><b>${st.filter(s=>s[0]==='Vencido').length}</b></div><div class="kpi"><span>Toca en los próximos 30 días</span><b>${st.filter(s=>s[0]==='Próximo').length}</b></div><div class="kpi g"><span>Al día</span><b>${st.filter(s=>s[0]==='Al día').length}</b></div><div class="kpi"><span>Equipos en bitácora</span><b>${all.length}</b></div>`;
  const av=all.filter(e=>daysBetween(TODAY,e.proximo)<=7&&e.avisadoPara!==e.proximo).sort((a,b)=>a.proximo.localeCompare(b.proximo));
  $('mN').hidden=!av.length;$('mN').textContent=av.length;
  $('mAv').innerHTML=av.map(e=>{const u=waMsg(e),[s,c,d]=eqSt(e);return`<div class="av"><span><b>${esc(e.cliente)}</b> · ${esc(e.equipo)}<br><span class="pill ${c}">${d<0?'vencido hace '+(-d)+' días':'en '+d+' días'}</span> ${esc(e.telefono||'sin teléfono')}</span>${u?`<a class="wa" href="${esc(u)}" target="_blank" rel="noopener" data-avis="${esc(e.id)}">Mandar aviso por WhatsApp</a>`:''}<button type="button" class="sm" data-agm="${esc(e.id)}">Agendar servicio</button></div>`}).join('')||'<p class="note" style="margin:0">No hay avisos pendientes. 👍</p>';
  const F=[['','Todos'],['Vencido','Vencidos'],['Próximo','Próximos 30 días'],['Al día','Al día'],...Object.keys(EQF).map(k=>[k,k])];
  $('mChips').innerHTML=F.map(([k,l])=>`<button type="button" data-mf="${esc(k)}" aria-pressed="${mFil===k}">${l}</button>`).join('');
  const rows=all.filter(e=>(!mFil||eqSt(e)[0]===mFil||e.equipo===mFil)&&(e.cliente+' '+e.descripcion).toLowerCase().includes(q)).sort((a,b)=>a.proximo.localeCompare(b.proximo));
  $('mTab').innerHTML='<thead><tr><th>Cliente</th><th>Equipo</th><th>Instalado</th><th>Último servicio</th><th>Próximo</th><th>Estado</th><th>Último aviso</th><th></th></tr></thead><tbody>'+(rows.map(e=>{const[s,c,d]=eqSt(e);const u=waMsg(e);return`<tr><td><b>${esc(e.cliente)}</b><br><span class="note" style="margin:0">${esc(e.telefono||'')}</span></td><td>${esc(e.equipo)}<br><span class="note" style="margin:0">${esc(e.descripcion)}</span></td><td>${fmtS(e.fechaInst)}</td><td>${fmtS(e.ultimo)}</td><td><b>${fmtS(e.proximo)}</b><br><span class="note" style="margin:0">cada ${esc(e.frecuencia)} meses</span></td><td><span class="pill ${c}">${s}</span></td><td>${e.avisado?fmtS(e.avisado):'—'}</td><td>${u?`<a class="sm" style="color:#1f9d55;font-weight:700;font-size:13px" href="${esc(u)}" target="_blank" rel="noopener" data-avis="${esc(e.id)}">Avisar</a> `:''}<button type="button" class="sm" data-agm="${esc(e.id)}">Agendar</button> <button type="button" class="sm" data-svm="${esc(e.id)}">Servicio hecho</button> <button type="button" class="sm" data-edm="${esc(e.id)}">Ver</button>${gin('equipos',e.id)}</td></tr>`}).join('')||'<tr><td colspan="8" class="empty">Sin equipos.</td></tr>')+'</tbody>'}
$('mQ').addEventListener('input',rMant);
$('mChips').addEventListener('click',e=>{const b=e.target.closest('[data-mf]');if(b){mFil=b.dataset.mf;rMant()}});
$('t-mant').addEventListener('click',e=>{
  const a=e.target.closest('[data-avis]');if(a){const x=DB.equipos[a.dataset.avis];setTimeout(()=>put('equipos',a.dataset.avis,{avisado:TODAY,avisadoPara:x.proximo},x.cliente+' · aviso de mantenimiento','avisar'),400);return}
  const g=e.target.closest('[data-agm]');if(g){const x=DB.equipos[g.dataset.agm];location.hash='agenda';setTimeout(()=>openCita(null,{f:x.proximo<TODAY?TODAY:x.proximo,h:9,data:{tipo:'Mantenimiento',cliente:x.cliente,telefono:x.telefono,domicilio:x.domicilio,servicio:'Mantenimiento de '+x.equipo.toLowerCase()+': '+x.descripcion,equipo:x.equipo,equipoRef:g.dataset.agm,suc:x.suc}}),50);return}
  const s=e.target.closest('[data-svm]');if(s){openForm('Registrar servicio hecho',[{k:'fecha',l:'Fecha del servicio',t:'date',req:1},{k:'tipo',l:'Tipo',t:'select',o:['Mantenimiento','Revisión','Garantía','Limpieza']},{k:'nota',l:'Qué se hizo',t:'area'}],{fecha:TODAY,tipo:'Mantenimiento'},o=>{servDone(s.dataset.svm,o.fecha,o.tipo,o.nota)});return}
  const d=e.target.closest('[data-edm]');if(d)openEq(d.dataset.edm)});
function openEq(id){const x=id?DB.equipos[id]:{equipo:'Paneles solares',fechaInst:TODAY,frecuencia:6};
  openForm(id?x.cliente:'Agregar equipo',[{k:'cliente',l:'Cliente',w:1,req:1},{k:'telefono',l:'Teléfono',t:'tel'},{k:'domicilio',l:'Domicilio'},{k:'equipo',l:'Equipo',t:'select',o:Object.keys(EQF)},{k:'descripcion',l:'Descripción (modelo, capacidad)'},{k:'fechaInst',l:'Fecha de instalación',t:'date',req:1},{k:'frecuencia',l:'Mantenimiento cada (meses)',t:'number',req:1},...(id&&isGen()?[{k:'ultimo',l:'Último servicio',t:'date'}]:[]),
    ...(id?[{k:'_h',t:'html',h:'<h3 class="sub" style="margin:4px 0">Servicios realizados</h3><ul class="log">'+(x.servicios||[]).slice().reverse().map(s=>`<li><b>${esc(s.tipo)}</b> · ${esc(fmtD(s.fecha))} · ${esc(nm(s.by))}<div class="m">${esc(s.nota||'')}</div></li>`).join('')+'</ul>'}]:[])],x,
    o=>{if(!o.cliente)return false;if(!o.frecuencia)o.frecuencia=EQF[o.equipo]||12;if(id&&'ultimo'in o&&!o.ultimo)o.ultimo=o.fechaInst;const ult=id?o.ultimo||x.ultimo:o.fechaInst;o.proximo=addMonths(ult||o.fechaInst,o.frecuencia);if(!id){o.ultimo=o.fechaInst;o.servicios=[{fecha:o.fechaInst,tipo:'Instalación',nota:o.descripcion,by:me}];o.avisadoPara=''}put('equipos',id,o,o.cliente+' · '+o.equipo);toast('Guardado')},id&&isAdmin()?()=>del('equipos',id,x.cliente):null)}
$('bEq').onclick=()=>openEq(null);

/* ---------- visor de fotos ---------- */
let zList=[],zI=0,zZ=1;
function zShow(){const it=zList[zI];if(!it)return;$('zImg').src=it.src;$('zCap').textContent=(zI+1)+' de '+zList.length+(it.cap?' · '+it.cap:'');zSet(1);$('zPrev').disabled=zI===0;$('zNext').disabled=zI>=zList.length-1}
function zSet(z){zZ=Math.max(1,Math.min(5,z));const w=$('zWrap'),im=$('zImg');w.classList.toggle('big',zZ>1);im.style.width=zZ>1?(zZ*100)+'%':''}
document.addEventListener('click',e=>{const im=e.target.closest('.evg img, .sheet .ph img');if(!im)return;const box=im.closest('.evg, .ph');const imgs=[...box.querySelectorAll('img')];
  zList=imgs.map(x=>({src:x.src,cap:[x.closest('figure')?.querySelector('figcaption b')?.textContent||x.alt,x.closest('figure')?.querySelector('textarea')?.value].filter(Boolean).join(': ')}));zI=imgs.indexOf(im);$('zdlg').showModal();zShow()});
$('zX').onclick=()=>$('zdlg').close();$('zPlus').onclick=()=>zSet(zZ+0.75);$('zMinus').onclick=()=>zSet(zZ-0.75);
$('zPrev').onclick=()=>{if(zI>0){zI--;zShow()}};$('zNext').onclick=()=>{if(zI<zList.length-1){zI++;zShow()}};
$('zImg').addEventListener('click',()=>zSet(zZ>1?1:2.5));
$('zdlg').addEventListener('keydown',e=>{if(e.key==='ArrowLeft')$('zPrev').click();if(e.key==='ArrowRight')$('zNext').click();if(e.key==='+'||e.key==='=')zSet(zZ+0.75);if(e.key==='-')zSet(zZ-0.75)});
$('zWrap').addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();zSet(zZ+(e.deltaY<0?0.25:-0.25))}},{passive:false});

/* ---------- cuentas y arranque ---------- */
const sv=id=>{for(const x of['vLogin','vWait','vApp','vVerify'])$(x).hidden=x!==id};
let unsubs=[];const stopAll=()=>{unsubs.forEach(f=>f());unsubs=[]};
const isAdminEmail=e=>ADMINS.map(x=>x.toLowerCase()).includes((e||'').toLowerCase());
let started=false,booted=false;
let roleNow='';
function listen(){
  stopAll();const adm=isAdmin(),gen=isGen();roleNow=USERS[me]?.r;OLD='';mOk=false;for(const o of[R0,M])for(const k in o)delete o[k];
  unsubs.push(onSnapshot(collection(fs,'usuarios'),q=>{for(const k in USERS)delete USERS[k];q.forEach(d=>{const u=d.data();USERS[d.id]={n:u.n||u.email,r:u.r||'operativo',aprobado:!!u.aprobado,email:u.email,suc:u.suc||'',slot:u.slot||'',bajaEn:u.bajaEn||0}});
    const mine=USERS[me];if(mine&&mine.aprobado&&mine.r!==roleNow){booted=false;for(const c of COLS)DB[c]={};listen();return}if(mine&&!mine.aprobado&&!isAdminEmail(auth.currentUser?.email)){gate();return}setWho();if(booted)route();if($('tdlg').open)drawTeam()},e=>{console.error(e);if(e.code==='permission-denied'){stopAll();gate()}}));
  /* para no pasar el límite gratuito de lecturas: oficina y dueño cargan 6 meses de agenda, 13 de dinero y cotizaciones */
  const d0=Date.now(),since=n=>ymd(new Date(d0-n*864e5));
  const src=adm?[['citas',[where('fms','>=',d0-183*864e5)]],['prods'],['cots',[where('fecha','>=',since(400))]],['stock'],['cfe'],['equipos'],['movs',[where('fecha','>=',since(400))]],...(V2?[['montos',[where('fms','>=',d0-243*864e5)]]]:[])]
    :[['citas',[where('fms','>=',d0-TWIN[0]*864e5),where('fms','<=',d0+TWIN[1]*864e5)]],['prods'],['stock'],['movs',[where('createdBy','==',me)]]];
  const got=new Set();
  src.forEach(([c,w],i)=>unsubs.push(onSnapshot(w?query(collection(fs,c),...w):collection(fs,c),q=>{q.docChanges().forEach(ch=>{const id=ch.doc.id,x=ch.type==='removed'?null:ch.doc.data();
      if(c==='montos'){if(x)M[id]=x;else delete M[id];if(DB.citas[id]&&R0[id])DB.citas[id]=conMontos(id,R0[id])}
      else if(c==='citas'){if(x){R0[id]=x;DB.citas[id]=conMontos(id,x)}else{delete R0[id];delete DB.citas[id]}}
      else if(x)DB[c][id]=x;else delete DB[c][id]});
    if(c==='montos')mOk=true;
    got.add(i);if(got.size===src.length)firstLoad();if(c==='citas')reconcile();if(booted){migrar();auditar()}persist()},e=>{console.error(c,e);toast('Sin acceso a '+c)})));
  for(const c of gen?['hist','histA']:adm?['hist']:[])unsubs.push(onSnapshot(query(collection(fs,c),orderBy('at','desc'),limit(200)),q=>{q.docChanges().forEach(ch=>{if(ch.type==='removed')delete DB.hist[ch.doc.id];else DB.hist[ch.doc.id]=ch.doc.data()});persist()},e=>console.error(c,e)));
  ALR={};ACC={};alrOk=false;aud.clear();mig.clear();let first=true;
  if(adm)unsubs.push(onSnapshot(query(collection(fs,'alertas'),orderBy('at','desc'),limit(300)),q=>{q.docChanges().forEach(ch=>{if(ch.type==='removed')delete ALR[ch.doc.id];else{ALR[ch.doc.id]=ch.doc.data();if(!first&&ch.type==='added'&&ch.doc.data().by!==me)toast('⚠ Alerta: '+ch.doc.data().txt)}});first=false;alrOk=true;auditar();rAlerts()},e=>console.error('alertas',e)));
  if(gen)unsubs.push(onSnapshot(query(collection(fs,'accesos'),orderBy('ms','desc'),limit(60)),q=>{q.docChanges().forEach(ch=>{ACC[ch.doc.id]=ch.doc.data()});rAlerts()},e=>console.error('accesos',e)));
  $('bAlr').hidden=!adm;$('bHist').hidden=!adm;
}
let recT=0;function reconcile(){if(!isAdmin()||!booted)return;clearTimeout(recT);recT=setTimeout(()=>{for(const[id,c]of Object.entries(DB.citas)){if(c.estado!=='Terminado')continue;
  if(c.tipo==='Instalación')eqFromCita(id,true);else if(c.equipoRef&&DB.equipos[c.equipoRef])servDone(c.equipoRef,c.fecha,c.tipo,c.detalle||c.notas||c.servicio,id,true)}},1500+Math.random()*2000)}
/* pasa los montos de las citas a su lugar aparte, donde el técnico no los puede leer */
const mig=new Set();let migT=0;
function migrar(){if(!V2||!isAdmin()||!mOk)return;clearTimeout(migT);migT=setTimeout(async()=>{if(!V2||!isAdmin()||!mOk)return;
  for(const[id,c]of Object.entries(R0)){if(mig.has(id)||!AMT.some(k=>(c[k]??'')!==''))continue;mig.add(id);
    const rec={...conMontos(id,c),updatedBy:me,updatedAt:Date.now()};if(!rec.fms&&rec.fecha)rec.fms=fms(rec.fecha);
    if(!await wrH('citas',id,rec,{mod:'agenda',ref:id,label:c.cliente||'',by:me,accion:'proteger',cambios:[]}).p)return}},1500)}
/* revisión automática desde la sesión del general: encuentra lo que alguien haya registrado brincándose los avisos de la pantalla */
let audT=0,alrOk=false;const aud=new Set();
function auditar(){if(!isGen()||!alrOk)return;clearTimeout(audT);audT=setTimeout(()=>{if(!isGen())return;const d0=Date.now()-30*864e5;
  const emp=x=>USERS[x]&&USERS[x].r!=='general';const L=Object.values(ALR);const ya=(ref,t)=>L.some(a=>a.ref===ref&&a.tipo===t);
  const av=(tipo,txt,ref,col)=>{const id=('auto-'+tipo+'-'+ref).slice(0,80);if(aud.has(id)||ALR[id]||ya(ref,tipo))return;aud.add(id);
    getDocFromServer(doc(fs,'alertas',id)).then(d=>{if(!d.exists())alerta(tipo,'Revisión automática: '+txt,ref,col,{auto:true},id)}).catch(()=>{})};
  for(const[id,q]of Object.entries(DB.cots)){if(!(q.updatedAt>d0)||!emp(q.updatedBy))continue;const it=q.items||[];
    const low=it.filter(i=>{const p=DB.prods[i.id];return p&&i.precio<p.precio*0.9&&!(p.updatedAt>q.updatedAt)});
    if(low.length)av('descuento',`la cotización ${q.folio||''} de ${q.cliente||''} (${nm(q.updatedBy)}) tiene precios más de 10% abajo de lista.`,id,'cots');
    if(q.estado!=='Cerrada'&&Math.abs(q.total-it.reduce((s,i)=>s+i.precio*i.cant,0))>1)av('descuento',`el total de la cotización ${q.folio||''} de ${q.cliente||''} (${nm(q.updatedBy)}) no coincide con sus conceptos.`,id,'cots')}
  const fot={};for(const[id,m]of Object.entries(DB.movs).sort((a,b)=>(a[1].createdAt||0)-(b[1].createdAt||0))){for(const e of m.ev||[]){if(!e.fid)continue;
      if(fot[e.fid]&&m.createdAt>d0&&emp(m.createdBy))av('foto',`${nm(m.createdBy)} usó la misma foto de ticket en dos gastos; el segundo es de ${money(m.monto)}.`,id,'movs');fot[e.fid]=1}
    if(m.createdAt>d0&&emp(m.createdBy)&&m.fecha&&Math.abs(daysBetween(m.fecha,ymd(new Date(m.createdAt))))>3)av('fecha',`${nm(m.createdBy)} registró un ${m.tipo} de ${money(m.monto)} con fecha ${fmtD(m.fecha)}, distinta al día en que lo capturó.`,id,'movs')}
  for(const[id,x]of Object.entries(DB.stock))if(x.tipo==='salida'&&x.createdAt>d0&&emp(x.createdBy)&&!Object.values(DB.citas).some(c=>c.folio&&c.folio===String(x.folio||'').trim()))
    av('stock',`${nm(x.createdBy)} sacó ${x.cant} × ${(DB.prods[x.prod]?.nombre||'').slice(0,40)} sin ligarlo a una cita.`,id,'stock')},6000)}
function firstLoad(){if(booted)return;booted=true;setTimeout(reconcile,500);migrar();auditar();bkBadge();
  if(isGen()&&!Object.keys(DB.prods).length){const P=sample().prods||{};for(const[k,p]of Object.entries(P)){const{updatedBy,updatedAt,createdBy,createdAt,...rest}=p;put('prods',k,rest,(p.nombre||'').slice(0,40),'crear')}}
  route();
}
/* hora del servidor: así nadie puede cambiar la hora del teléfono para registrar cosas con otra fecha */
const _now=Date.now.bind(Date);let skew=0;Date.now=()=>_now()+skew;
async function logAccess(u){try{const id=uid(),r=doc(fs,'accesos',id);const t0=_now();
  await setDoc(r,{by:u.uid,n:USERS[me]?.n||'',at:serverTimestamp(),ms:t0,disp:(navigator.userAgent.match(/iPhone|iPad|Android|Windows|Macintosh|Linux/)||['Otro'])[0]});
  const x=await getDocFromServer(r);const srv=x.data()?.at?.toMillis?.();if(srv)skew=srv-Math.round((t0+_now())/2);
  const h=new Date(Date.now()).getHours();if(!isGen()&&(h<7||h>=21))alerta('horario',`${nm(me)} entró al sistema a las ${new Date(Date.now()).toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})}, fuera del horario de trabajo.`)}catch(e){console.error('acceso',e)}}
async function gate(){const u=auth.currentUser;if((!u&&me)||(u&&me&&me!==u.uid)){/* al salir o cambiar de usuario se recarga, para que no queden datos del anterior en la pantalla */stopAll();$('vApp').hidden=true;location.reload();return}
  if(!u){stopAll();sv('vLogin');return}
  /* el administrador general debe confirmar su correo: así nadie puede registrarse antes con ese correo y quedarse con el control */
  if(isAdminEmail(u.email)&&!u.emailVerified){stopAll();sv('vVerify');$('vMail').textContent=u.email;return}
  me=u.uid;const ref=doc(fs,'usuarios',u.uid);let snap;
  try{snap=await getDoc(ref)}catch(e){console.error(e);snap=null}
  let d=snap&&snap.exists()?snap.data():null;const boss=isAdminEmail(u.email);
  if(!d&&boss){d={n:u.displayName||'Administrador general',email:u.email,usuario:u.email,r:'general',slot:'general',aprobado:true,at:Date.now()};
    try{await setDoc(ref,d)}catch(e){console.error(e);toast('No se pudo crear tu perfil')}}
  if(!d)d={n:'',email:u.email,r:'operativo',aprobado:false};
  if(boss&&(!d.aprobado||d.r!=='general'||d.slot!=='general')){d={...d,aprobado:true,r:'general',slot:'general'};await setDoc(ref,d).catch(()=>{})}
  USERS[me]={n:d.n,r:d.r,aprobado:d.aprobado,email:d.email};
  if(!d.aprobado){stopAll();$('wMail').textContent=(u.email||'').replace('@'+DOMINIO,'');sv('vWait');
    for(const c of COLS)DB[c]={};for(const k in PH)delete PH[k];
    /* cuenta dada de baja: se borra la copia de datos guardada en este teléfono */
    terminate(fs).then(()=>clearIndexedDbPersistence(fs)).catch(e=>console.error('limpiar',e));return}
  /* con mala señal no se queda esperando */
  await Promise.race([Promise.all([logAccess(u),probeV2()]),new Promise(r=>setTimeout(r,6000))]);if(auth.currentUser?.uid!==u.uid)return;
  sv('vApp');setWho();if(!started){started=true;setInterval(()=>tab==='agenda'&&rAgenda(),60000);setInterval(async()=>{if(me&&!V2&&auth.currentUser&&await probeV2())listen()},120000)}
  booted=false;listen();
}
onAuthStateChanged(auth,()=>gate());
const errTxt=e=>({'auth/invalid-credential':'Usuario o contraseña incorrectos.','auth/wrong-password':'Usuario o contraseña incorrectos.','auth/user-not-found':'No existe ese usuario.','auth/email-already-in-use':'Ese correo ya tiene cuenta. Usa “Entrar”.','auth/weak-password':'La contraseña debe tener al menos 6 caracteres.','auth/invalid-email':'Revisa el correo.','auth/too-many-requests':'Demasiados intentos. Espera unos minutos.','auth/network-request-failed':'Sin conexión a internet.'}[e.code]||e.message);
const toMail=x=>{x=x.trim().toLowerCase();return x.includes('@')?x:x.replace(/[^a-z0-9._-]/g,'')+'@'+DOMINIO};
let signup=false;
$('lMode').onclick=()=>{signup=!signup;$('lName').parentElement.hidden=!signup;$('lGo').textContent=signup?'Crear cuenta del dueño':'Entrar';$('lMode').textContent=signup?'Ya tengo cuenta':'Primera vez del administrador general';$('lErr').textContent='';$('lUserL').firstChild.textContent=signup?'Correo del administrador general':'Usuario o correo'};
$('lForm').onsubmit=async e=>{e.preventDefault();$('lErr').textContent='';const em=toMail($('lMail').value),pw=$('lPass').value;$('lGo').disabled=true;
  try{if(signup){if(!isAdminEmail(em)){$('lErr').textContent='Solo el administrador general crea su cuenta aquí. Si trabajas en SICOL, pídele tu usuario y contraseña.';return}
      const n=$('lName').value.trim();if(!n){$('lErr').textContent='Escribe tu nombre.';return}const c=await createUserWithEmailAndPassword(auth,em,pw);await updateProfile(c.user,{displayName:n});await sendEmailVerification(c.user).catch(()=>{});gate()}
    else await signInWithEmailAndPassword(auth,em,pw)}catch(x){$('lErr').textContent=errTxt(x)}finally{$('lGo').disabled=false}};
$('lForgot').onclick=async()=>{const em=toMail($('lMail').value);if(em.endsWith('@'+DOMINIO)){$('lErr').textContent='Si olvidaste tu contraseña, pídele al administrador general que te dé una nueva.';return}if(!em){$('lErr').textContent='Escribe tu correo y vuelve a tocar “Olvidé mi contraseña”.';return}
  try{await sendPasswordResetEmail(auth,em);$('lErr').textContent='Te mandamos un correo para cambiar la contraseña.'}catch(x){$('lErr').textContent=errTxt(x)}};
$('vDone').onclick=async()=>{const u=auth.currentUser;if(!u)return;await reload(u);if(!u.emailVerified){$('vErr').textContent='Todavía no aparece confirmado. Abre el correo y toca el enlace.';return}await u.getIdToken(true);gate()};
$('vResend').onclick=async()=>{try{await sendEmailVerification(auth.currentUser);$('vErr').textContent='Te lo volvimos a mandar. Revisa también Spam.'}catch(e){$('vErr').textContent=errTxt(e)}};
for(const b of document.querySelectorAll('.bOut'))b.onclick=()=>{stopAll();signOut(auth).then(()=>location.reload())};
/* equipo (solo administrador general): 1 general, 3 oficina, 5 técnicos */
const SLOTS=[['general','general','Administrador general'],['oficina1','admin','Oficina 1'],['oficina2','admin','Oficina 2'],['oficina3','admin','Oficina 3'],
  ['tecnico1','operativo','Técnico 1'],['tecnico2','operativo','Técnico 2'],['tecnico3','operativo','Técnico 3'],['tecnico4','operativo','Técnico 4'],['tecnico5','operativo','Técnico 5']];
let app2=null;function auth2(){if(!app2){app2=initializeApp(firebaseConfig,'altas');const a=getAuth(app2);if(location.hostname==='localhost'&&/emu/.test(location.search))connectAuthEmulator(a,'http://127.0.0.1:9099',{disableWarnings:true})}return getAuth(app2)}
const genPass=()=>{const w=['sol','luz','mar','rio','pino','roca','nube','foco','alto','clima'];return w[Math.random()*w.length|0]+(1000+Math.random()*9000|0)};
const userOf=u=>(u.email||'').endsWith('@'+DOMINIO)?u.email.split('@')[0]:u.email;
function drawTeam(){const by={};for(const[k,u]of Object.entries(USERS))if(u.aprobado&&u.slot)by[u.slot]=[k,u];
  $('tList').innerHTML=SLOTS.map(([sl,r,l])=>{const x=by[sl];return`<tr><td><b>${l}</b><br><small>${esc(ROLN[r])}</small></td>
  <td>${x?`<b>${esc(x[1].n)}</b><br><small>Usuario: ${esc(userOf(x[1]))}</small>`:'<span class="note" style="margin:0">Libre</span>'}</td>
  <td>${sl==='general'?'<small>Fijo</small>':x?`<button type="button" class="ghost sm" data-baja="${esc(x[0])}">Dar de baja</button>`:`<button type="button" class="pri sm" data-alta="${sl}">Dar de alta</button>`}</td></tr>`}).join('');
  const bajas=Object.entries(USERS).filter(([k,u])=>!u.aprobado);
  $('tBajas').innerHTML=bajas.length?'<h3 class="sub">Cuentas dadas de baja</h3><ul class="log">'+bajas.map(([k,u])=>`<li><b>${esc(u.n)}</b> · ${esc(ROLN[u.r]||'')} · usuario ${esc(userOf(u))}${u.bajaEn?' · baja '+esc(ago(u.bajaEn)):''}</li>`).join('')+'</ul><p class="note">Ya no pueden entrar ni ver nada. Lo que registraron sigue en el historial con su nombre.</p>':'';
  const n=Object.keys(by).length;$('tCount').textContent=n+' de 9 lugares ocupados';}
$('bTeam').onclick=()=>{drawTeam();$('tdlg').showModal()};
function altaForm(sl){const S=SLOTS.find(x=>x[0]===sl);let base=sl;const used=new Set(Object.values(USERS).map(u=>userOf(u)));let i=1;while(used.has(base))base=sl+'-'+(++i);
  openForm('Dar de alta · '+S[2],[{k:'n',l:'Nombre de la persona',w:1,req:1},{k:'usuario',l:'Usuario para entrar',req:1},{k:'pass',l:'Contraseña (mínimo 6)',req:1},
    {k:'_i',t:'html',h:`<p class="note" style="margin:0">Credencial: <b>${esc(ROLN[S[1]])}</b>. Al guardar te muestro el usuario y la contraseña para que se los mandes.</p>`}],{usuario:base,pass:genPass()},
    o=>{const usuario=o.usuario.trim().toLowerCase().replace(/[^a-z0-9._-]/g,'');if(!usuario||o.pass.length<6){toast('Revisa el usuario y la contraseña (mínimo 6)');return false}
      (async()=>{const a2=auth2();const email=usuario+'@'+DOMINIO;try{const c=await createUserWithEmailAndPassword(a2,email,o.pass);const nu=c.user.uid;await signOut(a2);
        await setDoc(doc(fs,'usuarios',nu),{n:o.n.trim(),email,usuario,r:S[1],slot:sl,aprobado:true,at:Date.now(),altaPor:me});
        showCred(o.n.trim(),usuario,o.pass,S[1])}catch(e){console.error(e);toast(e.code==='auth/email-already-in-use'?'Ese usuario ya existe. Usa otro (por ejemplo '+usuario+'2).':'No se pudo dar de alta: '+(e.code||e.message))}})()})}
function showCred(n,u,p,r){const txt=`Hola ${n.split(' ')[0]}, ya tienes acceso al sistema de SICOL.\nEntra a: ${location.origin+location.pathname}\nUsuario: ${u}\nContraseña: ${p}\nCredencial: ${ROLN[r]}`;
  openForm('Cuenta creada',[{k:'_c',t:'html',h:`<p style="margin:0">Mándale estos datos a <b>${esc(n)}</b>. La contraseña no se vuelve a mostrar.</p><pre style="white-space:pre-wrap;background:#f4f7fb;border:1px solid var(--line);border-radius:8px;padding:10px;font:inherit">${esc(txt)}</pre><a class="wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(txt)}">Mandar por WhatsApp</a>`}],{},()=>{});drawTeam()}
$('tList').onclick=e=>{const al=e.target.closest('[data-alta]'),bj=e.target.closest('[data-baja]');
  if(al)altaForm(al.dataset.alta);
  if(bj){const u=USERS[bj.dataset.baja];if(confirm('¿Dar de baja a '+u.n+'? Ya no podrá entrar ni ver nada, y su lugar queda libre.'))setDoc(doc(fs,'usuarios',bj.dataset.baja),{aprobado:false,slot:'',bajaEn:Date.now(),bajaPor:me},{merge:true}).then(()=>toast('Cuenta dada de baja')).catch(()=>toast('No se pudo dar de baja'))}};
/* alertas */
let ALR={},ACC={},aFil='nuevas';
const AT={bloqueado:'Intento bloqueado',borrar:'Pide borrar',dinero:'Cambio de montos',descuento:'Descuento / precio bajo',venta:'Venta',stock:'Material sin cita',fecha:'Fecha distinta',horario:'Fuera de horario',foto:'Foto repetida',producto:'Producto nuevo',precio:'Cambio de precio'};
function rAlerts(){const L=Object.entries(ALR).map(([id,a])=>({...a,id}));const nv=L.filter(a=>!a.visto&&(a.by!==me||a.auto)).length;$('nAlr').hidden=!nv;$('nAlr').textContent=nv;if($('adlg').open)drawAlerts()}
/* cifras comprobadas por el servidor, no por quien hizo el cambio */
const alrDet=a=>{const o=[];if('de'in a&&a.de!==a.a)o.push('Total: '+money(a.de)+' → '+money(a.a));if('deV'in a&&a.deV!==a.aV)o.push('Vendedor: '+nm(a.deV)+' → '+nm(a.aV));
  if(Array.isArray(a.antes)&&Array.isArray(a.despues))['Costo','Anticipo','Finiquito'].forEach((l,i)=>{if(a.antes[i]!==a.despues[i])o.push(l+': '+money(a.antes[i])+' → '+money(a.despues[i]))});return o.length?'<br><b>'+esc(o.join(' · '))+'</b>':''};
function drawAlerts(){const L=Object.entries(ALR).map(([id,a])=>({...a,id})).filter(a=>aFil==='todas'||!a.visto).sort((a,b)=>b.at-a.at);
  $('aChips').innerHTML=[['nuevas','Sin revisar'],['todas','Todas']].map(([k,l])=>`<button type="button" data-af="${k}" aria-pressed="${aFil===k}">${l}</button>`).join('');
  $('aList').innerHTML=L.map(a=>`<li class="${a.visto?'':'anew'}"><span class="pill ${a.tipo==='bloqueado'||a.tipo==='borrar'?'p-red':'p-amb'}">${esc(AT[a.tipo]||a.tipo)}</span> ${esc(a.txt)}${alrDet(a)}<br><small>${esc(ago(a.at))}${a.visto?' · revisada por '+esc(nm(a.vistoPor)):''}</small>
    ${isGen()&&a.tipo==='borrar'&&a.pendiente?`<div class="arow"><button type="button" class="danger sm" data-adel="${esc(a.id)}">Sí, borrar</button><button type="button" class="sm" data-ano="${esc(a.id)}">No borrar</button></div>`:''}
    ${isGen()&&!a.visto&&!(a.tipo==='borrar'&&a.pendiente)?`<div class="arow"><button type="button" class="sm" data-aok="${esc(a.id)}">Marcar revisada</button></div>`:''}</li>`).join('')||'<li>Sin alertas. Todo en orden.</li>';
  $('aAcc').parentElement.hidden=!isGen();
  if(isGen())$('aAcc').innerHTML=Object.values(ACC).sort((a,b)=>b.ms-a.ms).slice(0,40).map(x=>`<li><b>${esc(x.n||nm(x.by))}</b> entró ${esc(ago(x.at?.toMillis?.()||x.ms))} · ${esc(x.disp||'')}</li>`).join('')||'<li>Sin registros.</li>'}
$('bAlr').onclick=()=>{drawAlerts();$('adlg').showModal()};$('aX').onclick=()=>$('adlg').close();
$('adlg').addEventListener('click',e=>{const f=e.target.closest('[data-af]');if(f){aFil=f.dataset.af;drawAlerts();return}
  const done=(id,extra)=>setDoc(doc(fs,'alertas',id),{visto:true,vistoPor:me,vistoEn:Date.now(),...(extra||{})},{merge:true});
  const ok=e.target.closest('[data-aok]');if(ok)done(ok.dataset.aok);
  const no=e.target.closest('[data-ano]');if(no)done(no.dataset.ano,{pendiente:false,resultado:'rechazado'});
  const dl=e.target.closest('[data-adel]');if(dl){const a=ALR[dl.dataset.adel];if(a&&a.col==='cots'&&DB.cots[a.ref]){$('adlg').close();borrar('cots',a.ref,()=>done(dl.dataset.adel,{pendiente:false,resultado:'borrado'}))}else if(a&&DB[a.col]?.[a.ref]){del(a.col,a.ref,(a.txt.match(/"([^"]*)"/)||[])[1]||'');done(dl.dataset.adel,{pendiente:false,resultado:'borrado'});toast('Borrado')}else{done(dl.dataset.adel,{pendiente:false,resultado:'ya no existía'});toast('Ese registro ya no existe')}}});
/* ---------- respaldo (solo administrador general) ---------- */
const BK=['citas','montos','cots','movs','prods','stock','cfe','equipos','usuarios','alertas','hist','histA'];
const BKR={citas:'Cita',cots:'Cotización',movs:'Ingreso/egreso',prods:'Producto',stock:'Stock',cfe:'Trámite CFE',equipos:'Mantenimiento',fotos:'Foto'};
let bkBusy=false;
const bkDays=()=>{const t=store.get('sic-bk',0);return t?Math.floor((Date.now()-t)/864e5):null};
function bkBadge(){const d=bkDays();$('nBk').hidden=!isGen()||(d!==null&&d<7);$('bkLast').textContent=d===null?'En este equipo todavía no has descargado ningún respaldo.':'Último respaldo en este equipo: '+(d===0?'hoy':'hace '+d+(d===1?' día':' días'))+'.'}
function saveFile(name,parts){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(parts,{type:'application/json'}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
/* lee una colección completa del servidor, por páginas */
async function* pages(c,n){let last=null;for(;;){const q=await getDocsFromServer(query(collection(fs,c),orderBy(documentId()),...(last?[startAfter(last)]:[]),limit(n)));if(q.docs.length)yield q.docs;if(q.docs.length<n)return;last=q.docs[q.docs.length-1]}}
const bkHead=t=>`{"app":"SICOL","tipo":"${t}","fecha":"${new Date(Date.now()).toISOString()}","cols":{`;
async function bkRun(f){if(bkBusy)return;bkBusy=true;for(const b of['bkGo','bkFot','bkRes'])$(b).disabled=true;try{await f()}catch(e){console.error('respaldo',e);$('bkMsg').textContent='No se pudo terminar: '+(e.code==='permission-denied'?'no tienes permiso.':e.code==='resource-exhausted'?'se acabó el límite gratuito de hoy; intenta mañana.':'revisa tu internet e intenta otra vez.')+' No se guardó ningún archivo incompleto.'}finally{bkBusy=false;for(const b of['bkGo','bkFot','bkRes'])$(b).disabled=false}}
$('bBk').onclick=()=>{bkBadge();$('bkMsg').textContent='';$('bkList').innerHTML='';$('bdlg').showModal()};$('bkX').onclick=()=>$('bdlg').close();
$('bkGo').onclick=()=>bkRun(async()=>{const parts=[bkHead('datos')];let n=0,fc=0;
  for(const c of BK){if(c==='montos'&&!V2)continue;$('bkMsg').textContent='Leyendo '+c+'…';parts.push((fc++?',':'')+JSON.stringify(c)+':{');let k=0;
    for await(const ds of pages(c,500))for(const d of ds){parts.push((k++?',':'')+JSON.stringify(d.id)+':'+JSON.stringify(d.data()));n++}parts.push('}')}
  parts.push('}}');saveFile('sicol-respaldo-'+ymd(new Date())+'.json',parts);store.set('sic-bk',Date.now());bkBadge();$('bkMsg').textContent='Listo: '+n+' registros descargados. Guarda el archivo en un lugar seguro, porque trae datos de clientes.'});
$('bkFot').onclick=()=>bkRun(async()=>{let parts=[],k=0,n=0,f=0;const out=()=>{f++;saveFile('sicol-fotos-'+ymd(new Date())+'-'+f+'.json',[bkHead('fotos')+'"fotos":{',...parts,'}}}']);parts=[];k=0};
  for await(const ds of pages('fotos',50)){for(const d of ds){parts.push((k++?',':'')+JSON.stringify(d.id)+':'+JSON.stringify(d.data()));n++}$('bkMsg').textContent='Leyendo fotos: '+n+'…';if(k>=400)out()}
  if(k)out();$('bkMsg').textContent=n?'Listo: '+n+' fotos en '+f+(f===1?' archivo.':' archivos.'):'Todavía no hay fotos.'});
/* recuperar: solo agrega lo que ya no existe; nunca pisa lo que hay */
let bkMiss=[];
$('bkRes').onclick=()=>$('bkFile').click();
$('bkFile').onchange=e=>{const file=e.target.files[0];e.target.value='';if(!file)return;bkRun(async()=>{$('bkList').innerHTML='';
  if(!V2){$('bkMsg').textContent='Para recuperar primero hay que publicar las reglas nuevas en Firebase.';return}
  let B;try{B=JSON.parse(await file.text())}catch{B=null}if(B?.app!=='SICOL'||!B.cols){$('bkMsg').textContent='Ese archivo no es un respaldo de SICOL.';return}
  $('bkMsg').textContent='Comparando con lo que hay ahora…';bkMiss=[];
  for(const c of Object.keys(BKR)){const X=B.cols[c];if(!X)continue;const ids=new Set();
    if(c==='fotos'){for(const id of Object.keys(X))if((await getDocFromServer(doc(fs,c,id))).exists())ids.add(id)}
    else for await(const ds of pages(c,500))for(const d of ds)ids.add(d.id);
    for(const[id,x]of Object.entries(X))if(!ids.has(id))bkMiss.push({c,id,x:c==='citas'?{...x,...Object.fromEntries(AMT.map(k=>[k,B.cols.montos?.[id]?.[k]??x[k]??'']))}:x})}
  if(!bkMiss.length){$('bkMsg').textContent='No falta nada: todo lo del respaldo sigue en el sistema.';return}
  $('bkMsg').textContent='Esto está en el respaldo del '+fmtD(ymd(new Date(B.fecha)))+' y ya no está en el sistema. Marca lo que quieras recuperar.';
  $('bkList').innerHTML='<label class="ck"><input type="checkbox" id="bkAll"> Marcar todo</label>'+bkMiss.map((m,i)=>`<label class="ck"><input type="checkbox" data-bk="${i}"> <span class="pill">${BKR[m.c]}</span> ${esc(bkLab(m))}</label>`).join('')+'<button type="button" class="pri" id="bkDo">Recuperar lo marcado</button>'})};
const bkLab=({c,x})=>c==='fotos'?'tomada '+ago(x.at||0):[x.cliente||x.proveedor||x.nombre||DB.prods[x.prod]?.nombre||'',x.folio||'',x.fecha?fmtS(x.fecha):'',c==='movs'?money(x.monto):c==='stock'?x.tipo+' '+x.cant:''].filter(Boolean).join(' · ').slice(0,140);
$('bkList').addEventListener('click',e=>{if(e.target.id==='bkAll'){for(const x of $('bkList').querySelectorAll('[data-bk]'))x.checked=e.target.checked;return}
  if(e.target.id!=='bkDo')return;const L=[...$('bkList').querySelectorAll('[data-bk]:checked')].map(x=>bkMiss[+x.dataset.bk]);if(!L.length){toast('Marca al menos uno');return}
  bkRun(async()=>{let ok=0;$('bkList').innerHTML='';for(const m of L){let r;
    if(m.c==='fotos')r=await setDoc(doc(fs,'fotos',m.id),m.x).then(()=>true).catch(e=>{console.error(e);return false});
    else{const lab=bkLab(m),rec={...clean(m.x),updatedBy:me,updatedAt:Date.now()};if(!rec.createdBy)rec.createdBy=me;r=await wrH(m.c,m.id,rec,{mod:MODN[m.c],ref:m.id,label:lab,by:me,accion:'restaurar',cambios:[]}).p}
    if(r)ok++;$('bkMsg').textContent='Recuperando '+ok+' de '+L.length+'…'}
    $('bkMsg').textContent=ok===L.length?'Listo: se recuperaron '+ok+'.':'Se recuperaron '+ok+' de '+L.length+'. Los demás no se pudieron guardar.'})});
}
