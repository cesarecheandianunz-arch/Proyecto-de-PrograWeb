// Cliente de la API (repositorio ProyectoPrograWeb-Backend).
// Úsalo en todas las HU en lugar de `fetch` directo:
//   const datos = await apiFetch('/encargado/historial');
//   await apiFetch('/encargado/pagos', { method: 'POST', body: { estudianteId, monto } });
//
// - Local: VITE_API_URL no existe y se usa '/api' (el proxy de vite.config.js lo manda al puerto 3000).
// - GitHub Pages: VITE_API_URL = https://TU-API.onrender.com/api (variable de GitHub Actions).
const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const CLAVE_TOKEN = 'token-sesion';

// "Recordarme" → localStorage (sobrevive al cerrar el navegador); si no, sessionStorage.
export function guardarToken(token, recordarme) {
  try {
    borrarToken();
    (recordarme ? localStorage : sessionStorage).setItem(CLAVE_TOKEN, token);
  } catch { /* sin almacenamiento la sesión dura hasta recargar */ }
}

export function leerToken() {
  try {
    return sessionStorage.getItem(CLAVE_TOKEN) || localStorage.getItem(CLAVE_TOKEN) || '';
  } catch {
    return '';
  }
}

export function borrarToken() {
  try {
    sessionStorage.removeItem(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_TOKEN);
  } catch { /* nada que borrar */ }
}

// Hace la petición, agrega el token y convierte la respuesta en JSON.
// Si la API responde con error lanza un Error con:
//   error.message → mensaje general · error.errores → errores por campo · error.status → código HTTP
export async function apiFetch(ruta, opciones = {}) {
  const token = leerToken();
  const { body, headers, ...resto } = opciones;
  const respuesta = await fetch(API_URL + ruta, {
    ...resto,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    const error = new Error(datos?.error || (datos?.errores ? 'Revisa los campos marcados.' : `Error ${respuesta.status}`));
    error.status = respuesta.status;
    error.errores = datos?.errores || {};
    throw error;
  }
  return datos;
}
