// Configuración del proyecto de Firebase de SICOL.
// Consola de Firebase > Configuración del proyecto > Tus apps > Web > firebaseConfig.
// Estos datos no son secretos: la seguridad la dan las reglas (firestore.rules).
export const firebaseConfig = {
  apiKey: "AIzaSyDQJES9MpMjnzcQX3z7VP7_ZCTAL48hWH4",
  authDomain: "sicol-f728a.firebaseapp.com",
  projectId: "sicol-f728a",
  storageBucket: "sicol-f728a.firebasestorage.app",
  messagingSenderId: "390554614096",
  appId: "1:390554614096:web:9e4b05f5f46bf27d7d5455"
};

// Correos que entran como administradores sin esperar aprobación.
// Deben ser los mismos que están en firestore.rules (función adminEmail).
export const ADMINS = ["hayjale64@gmail.com"];

// Los usuarios que crea el administrador general (oficina1, tecnico1...) entran sin correo:
// por dentro se guardan como usuario@DOMINIO. No tiene que existir; no se mandan correos ahí.
export const DOMINIO = "sicol.equipo";

// Dirección del servidor que manda las cotizaciones por WhatsApp (carpeta servidor-whatsapp).
// Vacía = el botón trabaja como antes: abre WhatsApp y cada quien lo manda.
export const WHATSAPP_URL = "";
