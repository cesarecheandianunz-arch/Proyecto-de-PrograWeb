import { createContext, useContext, useState, useEffect } from 'react';
import { leerObjeto } from '../utils/almacenamiento';
import { apiFetch, guardarToken, leerToken, borrarToken } from '../utils/api';
import { usePrestamos } from './PrestamosContext';

const CuentaContext = createContext();

// Sesión real con la API (HU-1). El token se guarda con guardarToken() y apiFetch() lo envía solo.
// `estudiante` se mantiene para las pantallas que aún usan los datos locales (HU-3 y HU-4).
export function CuentaProvider({ children }) {
  const { estudiantes } = usePrestamos();
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(() => Boolean(leerToken()));
  const [vista, setVista] = useState(() => leerObjeto('vista-demo-v1', { estudianteId: 'renzo' }));

  useEffect(() => {
    try { localStorage.setItem('vista-demo-v1', JSON.stringify(vista)); } catch { /* Solo afecta a la selección de vista. */ }
  }, [vista]);

  // Al abrir la app: si hay token guardado, se pregunta a la API quién es.
  useEffect(() => {
    if (!leerToken()) return;
    apiFetch('/auth/me')
      .then((datos) => setUsuario(datos.usuario))
      .catch(() => borrarToken()) // token vencido o inválido
      .finally(() => setCargando(false));
  }, []);

  async function iniciarSesion(correo, password, recordarme) {
    const datos = await apiFetch('/auth/login', { method: 'POST', body: { correo, password, recordarme } });
    guardarToken(datos.token, recordarme);
    setUsuario(datos.usuario);
    seleccionarEstudiante(datos.usuario.correo);
    return datos.usuario;
  }

  function cerrarSesion() {
    borrarToken();
    setUsuario(null);
  }

  // Vista de demostración (sin sesión): elige un estudiante de los datos locales.
  function seleccionarEstudiante(correo) {
    const encontrado = estudiantes.find((e) => e.correo === correo.trim().toLowerCase());
    setVista({ estudianteId: encontrado ? encontrado.id : 'renzo' });
  }

  let estudiante = estudiantes.find((e) => e.id === vista.estudianteId) || estudiantes[0];
  if (usuario?.rol === 'ESTUDIANTE') {
    const local = estudiantes.find((e) => e.correo === usuario.correo);
    const datosReales = { nombre: usuario.nombre, nombres: usuario.nombres, apellidos: usuario.apellidos, carrera: usuario.carrera, ciclo: String(usuario.ciclo ?? ''), celular: usuario.celular || '', correo: usuario.correo };
    estudiante = local ? { ...local, ...datosReales } : { id: usuario.id, deuda: 0, bloqueada: false, ...datosReales };
  }

  return (
    <CuentaContext.Provider value={{ usuario, setUsuario, cargando, iniciarSesion, cerrarSesion, estudiante, seleccionarEstudiante }}>
      {children}
    </CuentaContext.Provider>
  );
}

export function useCuenta() { return useContext(CuentaContext); }
