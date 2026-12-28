# Servidor de WhatsApp de SICOL

Manda las cotizaciones en PDF desde el número de la empresa. Es un Worker de Cloudflare que habla con Telnyx.

## Qué hace
- `POST /enviar?cot=ID` (el cuerpo es el PDF): lee la cotización en Firestore con la sesión de quien la manda, así que valen las mismas reglas de la app: Oficina y general sí, Técnico no. El teléfono y el folio salen de lo guardado, no de lo que diga el navegador.
- `GET /estado?cot=ID&msg=ID`: dice si el mensaje ya se entregó o falló.
- `GET /pdf/LLAVE`: de aquí recoge Telnyx el archivo. La llave es al azar y el PDF se borra a las 24 horas.
- Tope de 100 envíos al día (`TOPE_DIARIO`).

## Ponerlo en marcha
1. Cloudflare > Workers & Pages > Create > importar el repositorio `sicol`, con directorio raíz `servidor-whatsapp`.
2. En Settings > Variables and Secrets agregar dos secretos: `TELNYX_API_KEY` y `NUMERO` (el WhatsApp de la empresa, 10 dígitos). Nunca van en este repositorio: es público.
3. En Telnyx vincular el número con la opción de coexistencia y esperar a que quede `active`.
4. Crear la plantilla de abajo y esperar la aprobación de Meta.
5. Poner la dirección del Worker en `WHATSAPP_URL` de `config.js`, sin diagonal al final. Mientras esté vacía, el botón trabaja como antes.

## Plantilla
- Nombre `cotizacion_sicol`, idioma `es_MX`, categoría Utilidad, encabezado de documento.
- Texto: `Hola {{1}}, le compartimos la cotización {{2}} que nos solicitó. Si tiene alguna duda, puede responder a este mensaje. Servicios Integrales de Colima.`
- {{1}} es el primer nombre del cliente y {{2}} el folio.
