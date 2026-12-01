// Cliente único para hablar con la API. Todas las pantallas lo usan (en vez de repetir fetch).
// En desarrollo, Vite reenvía /api al backend (vite.config.js). Al desplegar, define VITE_API_URL
// con la URL del API en Render, por ejemplo: https://almacen-api.onrender.com/api
import { leerToken } from '../utils/api';

const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, ''); // sin '/' final

// Error con el estado HTTP y el cuerpo que devolvió la API ({ error } o { errores }).
export class ErrorApi extends Error {
  constructor(status, cuerpo) {
    super(cuerpo?.error || (status === 0 ? 'No se pudo conectar con el servidor.' : 'Error ' + status));
    this.status = status;
    this.errores = cuerpo?.errores || null;
  }
  // 401 = sin sesión, 403 = rol sin permiso
  get sinSesion() { return this.status === 401 || this.status === 403; }
}

export async function api(ruta, { metodo = 'GET', cuerpo } = {}) {
  // La sesión de HU-1 es un token (JWT): se envía en la cabecera Authorization, no en una cookie.
  const token = leerToken();
  const cabeceras = {};
  if (cuerpo !== undefined) cabeceras['Content-Type'] = 'application/json';
  if (token) cabeceras.Authorization = 'Bearer ' + token;
  let respuesta;
  try {
    respuesta = await fetch(BASE + ruta, {
      method: metodo,
      headers: cabeceras,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
  } catch {
    throw new ErrorApi(0, null);
  }
  const texto = await respuesta.text();
  let datos = null;
  try { datos = texto ? JSON.parse(texto) : null; } catch { /* respuesta que no es JSON */ }
  if (!respuesta.ok) throw new ErrorApi(respuesta.status, datos);
  return datos;
}

// Arma "?a=1&b=2" omitiendo los valores vacíos.
export function consulta(parametros) {
  const p = new URLSearchParams();
  for (const [clave, valor] of Object.entries(parametros)) {
    if (valor !== undefined && valor !== null && valor !== '') p.set(clave, valor);
  }
  const texto = p.toString();
  return texto ? '?' + texto : '';
}

// Cuando una pantalla cambia solicitudes o préstamos, el panel vuelve a pedir sus contadores.
export function avisarCambioEncargado() {
  window.dispatchEvent(new Event('resumen-encargado'));
}
