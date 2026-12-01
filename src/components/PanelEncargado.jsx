
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useInventario } from '../context/InventarioContext';
import { useCuenta } from '../context/CuentaContext';

// Cliente HTTP real desarrollado por HU-1
import { apiFetch } from '../utils/api';

import { hoyISO, mostrarFecha } from '../utils/prestamos';

export default function PanelEncargado({ children }) {

  // Inventario dinámico de HU-2
  const { errorPersistencia, unidades } = useInventario();

  // Sesión real de HU-1
  const { usuario, cerrarSesion } = useCuenta();

  // Contadores dinámicos de HU-4
  const [resumen, setResumen] = useState({
    pendientes: '—',
    activos: '—',
    vencidos: '—'
  });

  const [busqueda, setBusqueda] = useState('');
  const navigate = useNavigate();

  // Consultar los contadores utilizando el JWT real
  useEffect(() => {

    let activo = true;

    async function cargarResumen() {

      if (!usuario) {
        return;
      }

      try {

        const datos = await apiFetch('/encargado/resumen');

        if (activo) {
          setResumen(datos);
        }

      } catch {

        // Si HU-4 todavía no está disponible,
        // el inventario debe continuar funcionando.
        if (activo) {
          setResumen({
            pendientes: '—',
            activos: '—',
            vencidos: '—'
          });
        }
      }
    }

    cargarResumen();

    // Actualizar cuando otra HU modifica un préstamo
    window.addEventListener(
      'resumen-encargado',
      cargarResumen
    );

    return () => {

      activo = false;

      window.removeEventListener(
        'resumen-encargado',
        cargarResumen
      );
    };

  }, [usuario]);

  // Mostrar los datos del usuario autenticado
  const nombre = usuario?.nombre || 'Sin sesión';
  const lugar = usuario?.almacen || usuario?.rol || '';

  const iniciales = usuario
    ? (
        (usuario.nombres?.[0] || '') +
        (usuario.apellidos?.[0] || '')
      ).toUpperCase()
    : '—';

  // Cerrar la sesión y eliminar el JWT
  function salir() {

    cerrarSesion();
    navigate('/');
  }

  // Buscador de nuestra HU-2
  function buscarInventario(evento) {

    evento.preventDefault();

    if (busqueda.trim() === '') {

      navigate('/encargado/inventario', {
        state: { busquedaInventario: true }
      });

    } else {

      navigate(
        '/encargado/inventario?codigo=' +
        encodeURIComponent(busqueda.trim()),
        {
          state: { busquedaInventario: true }
        }
      );
    }
  }

  return (

    <div className="min-h-screen flex flex-col">

      <header className="bg-white border-b border-borde min-h-16 p-4 flex flex-wrap items-center gap-4">

        <Link
          to="/encargado/inventario"
          className="flex items-center gap-2 font-semibold text-primario"
        >
          <span className="w-5 h-5 rounded bg-primario"></span>
          Almacén de Equipos
        </Link>

        <span className="text-xs font-semibold uppercase border border-acento text-alerta bg-amber-50 px-2 py-1 rounded">
          Panel del encargado
        </span>

        {/* Buscador de equipos y unidades */}
        <form
          onSubmit={buscarInventario}
          role="search"
          className="flex flex-1 gap-2 min-w-0 max-w-md"
        >

          <input
            aria-label="Buscar en el inventario"
            value={busqueda}
            onChange={(evento) => {
              setBusqueda(evento.target.value);
            }}
            className="flex-1 min-w-0 border border-borde rounded px-3 py-2 text-sm font-mono bg-fondo"
            placeholder="Código, nombre o modelo"
          />

          <button
            type="submit"
            className="border border-primario text-primario rounded px-3 py-2 text-sm"
          >
            Buscar
          </button>

        </form>

        <div className="ml-auto flex flex-wrap items-center gap-4 text-sm">

          <Link
            to="/encargado/solicitudes"
            className="bg-primario-suave px-3 py-1 rounded"
          >

            Solicitudes pendientes

            <b className="bg-primario text-white px-2 rounded ml-1">
              {resumen.pendientes}
            </b>

          </Link>

          <Link
            to="/mi-cuenta"
            className="flex items-center gap-2 text-gris"
          >

            {nombre}
            {lugar && ` · ${lugar}`}

            <span className="w-8 h-8 rounded bg-primario text-white grid place-items-center text-xs">
              {iniciales}
            </span>

          </Link>

        </div>

      </header>

      <div className="flex flex-col md:flex-row flex-1">

        <aside className="w-44 lg:w-60 shrink-0 bg-white border-r border-borde p-4 text-sm max-md:w-full">

          <p className="text-xs font-semibold text-gris uppercase mb-2">
            Operación
          </p>

          {/* HU-2 */}
          <Link
            to="/encargado/inventario"
            className="block px-3 py-2 rounded hover:bg-primario-suave"
          >
            Inventario
            <b className="float-right">{unidades.length}</b>
          </Link>

          {/* HU-4 */}
          <Link
            to="/encargado/solicitudes"
            className="block px-3 py-2 rounded hover:bg-primario-suave"
          >
            Solicitudes
            <b className="float-right">{resumen.pendientes}</b>
          </Link>

          <Link
            to="/encargado/prestamos"
            className="block px-3 py-2 rounded hover:bg-primario-suave"
          >
            Préstamos vigentes
            <b className="float-right">{resumen.activos}</b>
          </Link>

          <Link
            to="/encargado/prestamos?estado=vencidos"
            className="block px-3 py-2 rounded hover:bg-primario-suave"
          >
            Vencidos
            <b className="float-right text-peligro">
              {resumen.vencidos}
            </b>
          </Link>

          {/* HU-5 */}
          <Link
            to="/encargado/devolucion"
            className="block px-3 py-2 rounded hover:bg-primario-suave"
          >
            Devoluciones
          </Link>

          <Link
            to="/encargado/historial"
            className="block px-3 py-2 rounded hover:bg-primario-suave"
          >
            Historial de estudiante
          </Link>

          {/* HU-1: opciones exclusivas del jefe */}
          {usuario?.rol === 'JEFE' && (

            <>

              <p className="text-xs font-semibold text-gris uppercase mt-4 mb-2">
                Jefe de laboratorio
              </p>

              <Link
                to="/encargado/aprobaciones"
                className="block px-3 py-2 rounded hover:bg-primario-suave"
              >
                Aprobar encargados
              </Link>

            </>
          )}

          <hr className="my-4 border-borde" />

                      <Link
                to="/catalogo?vista=publico"
                className="block px-3 py-2 rounded text-primario hover:bg-primario-suave"
            >
                Ver catálogo público
            </Link>

          <button
            onClick={salir}
            className="block w-full text-left px-3 py-2 rounded text-gris hover:bg-primario-suave"
          >
            Cerrar sesión
          </button>

        </aside>

        <main className="flex-1 min-w-0 p-4 md:p-8">

          {errorPersistencia && (

            <p
              role="alert"
              className="bg-amber-50 text-alerta p-3 mb-4"
            >
              {errorPersistencia}
            </p>
          )}

          {children}

        </main>

      </div>

      <footer className="bg-[#13201f] text-gray-300 text-sm px-6 py-4">

        Almacén de Equipos · Panel del encargado

        {usuario?.almacen && ` · ${usuario.almacen}`}

        <div className="flex flex-wrap gap-4 mt-2">

          <Link
            to="/encargado/ayuda"
            className="underline"
          >
            Manual del encargado
          </Link>

          <span>Soporte: sistemas@ulima.edu.pe</span>

          <span>
            Fecha de consulta: {mostrarFecha(hoyISO())}
          </span>

        </div>

      </footer>

    </div>
  );
}
