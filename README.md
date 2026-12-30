# SICOL · versión real (Firebase + GitHub Pages)

Misma app que la demo, pero con cuentas, datos compartidos en tiempo real e historial que nadie puede borrar.

## Qué guarda y dónde
- Firestore: citas, cots (cotizaciones), movs (ingresos/egresos, solo admin), prods, stock, cfe, equipos (bitácora), fotos (una foto comprimida por documento; las de dinero llevan priv y el técnico solo ve las suyas), montos (costo/anticipo/finiquito de cada cita, aparte porque el técnico lee la cita), hist / histA (historial inmutable; histA = movimientos de dinero, solo admin), usuarios.
- No usa Firebase Storage, así que funciona en el plan gratuito (Spark) sin tarjeta.

## Puesta en marcha
1. Crear proyecto en console.firebase.google.com (cuenta de Google de SICOL).
2. Authentication → Comenzar → activar Correo electrónico/contraseña.
3. Firestore Database → Crear → modo producción → ubicación nam5.
4. Configuración del proyecto → Tus apps → Web → copiar firebaseConfig a config.js.
5. Poner el/los correos de administrador en config.js (ADMINS) y en firestore.rules (adminEmail).
6. Firestore → Reglas → pegar firestore.rules → Publicar.
7. Authentication → Configuración → Dominios autorizados → agregar el dominio donde quede (p. ej. usuario.github.io).
8. Subir la carpeta a un repo con GitHub Pages.

## Credenciales
- Administrador general (correos en ADMINS): ve todo, incluidos totales, utilidad y gráficas de ingresos/egresos. Aprueba cuentas, da credenciales, corrige y borra.
- Oficina (rol interno `admin`): todas las pestañas; ve y carga ingresos y egresos (lista completa) pero sin totales, utilidad ni gráficas. No corrige dinero ya guardado ni ventas cerradas, da de alta y modifica productos (alta y cambio de precio con alerta al general), no borra.
- Stock: solo material que se compra fuera (paneles, inversores, pastillas). Entradas (compras y sobrantes) solo el general; salidas cualquiera. Cable y material del día va como gasto.
- Técnico (rol interno `operativo`): solo Agenda (citas de 7 días atrás a 14 adelante, sin montos), Stock y "Mis gastos" (carga egresos con foto del ticket obligatoria; solo ve los suyos). No ve cotizador, ventas, CFE, bitácora de mantenimiento ni historial. El servidor no le entrega más citas que esa ventana, así que no puede bajar la lista de clientes.

## Candados antirrobo (en las reglas del servidor, no se brincan desde el navegador)
- Todo cambio va firmado por quien está conectado, con hora real del servidor (±10 min; lo capturado sin señal puede llegar hasta 7 días después con sello srvAt) y con su renglón de historial en la misma operación.
- Historial, alertas, fotos y registro de accesos no se pueden editar ni borrar.
- El general tiene “Editar” y “Borrar” al lado de cada registro en todas las pestañas. Al borrar una venta se le pregunta si también se van su cita, su trámite CFE y sus pagos.
- Borrar: solo el general. Los demás mandan una solicitud que aparece en Alertas con “Sí, borrar / No borrar”.
- Alertas automáticas: intento bloqueado, cambio de montos en citas, cotización >10% abajo de lista, venta abajo de lo cotizado o a nombre de otro vendedor, salida de material sin cita, dinero registrado con fecha distinta a hoy, entrada fuera de horario (antes de 7:00 o después de 21:00).

- El servidor exige la alerta, con cifras reales, para bajar una cotización, cambiarle el vendedor o cambiar montos ya puestos; y exige ticket propio en los gastos del técnico.
- Revisión automática: la sesión del general busca precios bajos, totales que no cuadran, tickets repetidos, fechas raras y salidas sin cita.

## PDF
- pdf.js arma la cotización y la orden como archivo con vendor/jspdf.js 4.2.1 y vendor/jspdf-autotable.js 5.0.9. En teléfono se comparte con el PDF adjunto; en computadora se descarga y se abre el chat de WhatsApp.

## WhatsApp
- Con WHATSAPP_URL en config.js, el botón "Enviar PDF por WhatsApp" manda la cotización guardada directo desde el número de la empresa y anota el envío (waEnvio). El servidor y cómo ponerlo en marcha están en servidor-whatsapp/README.md.

## Respaldo
- Botón Respaldo (solo general): descarga datos y fotos en .json y recupera lo que falte, sin pisar lo que existe. No hay respaldo automático.

## Cambios de reglas
- La app lee sistema/reglas para saber si ya están publicadas las reglas con "montos"; si no, trabaja como antes. Publicar primero la app y luego las reglas.

## Uso
- Guía completa paso a paso: Claude Doc "SICOL: pasar el sistema a la versión real".
- El dueño entra la primera vez con "Primera vez del administrador general" (solo funciona con los correos de ADMINS).
- En Equipo hay 9 lugares (1 general, 3 oficina, 5 técnicos). Solo el general da de alta (crea usuario y contraseña) y de baja. Nadie se registra solo.
- Los empleados entran con usuario (oficina1, tecnico1...) que por dentro es usuario@DOMINIO (config.js).
- Al dar de baja se le corta el acceso y se borra la copia local de datos de su teléfono.
- Para el plan gratuito: oficina/dueño cargan 6 meses de agenda y 13 de dinero/cotizaciones; historial últimos 200.
- El catálogo de productos se carga solo la primera vez que entra el general.

## Probar en local
firebase emulators:start --project demo-sicol --only auth,firestore  (con firebase.json de esta carpeta)
y abrir http://localhost:PUERTO/?emu=1
