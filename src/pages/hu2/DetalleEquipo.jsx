
import { useState, useEffect } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import PanelEncargado from '../../components/PanelEncargado';
import Etiqueta from '../../components/Etiqueta';
import CampoInventario from '../../components/CampoInventario';
import ModalInventario from '../../components/ModalInventario';
import { useInventario } from '../../context/InventarioContext.jsx';
import {
  estadosPermitidos,
  validarUnidad,
  validarCondiciones
} from './inventarioUtils';

const campoClase = 'w-full border border-borde rounded px-3 py-2';

// Comprobar también si la unidad tiene solicitudes aprobadas
function cambiosPermitidos(unidad) {

  if (unidad.solicitudes?.length > 0) {
    return [];
  }

  return estadosPermitidos(unidad);
}

export default function DetalleEquipo() {

  // Recuperar el ID desde la URL
  const { id } = useParams();
  const location = useLocation();

  // Importar las operaciones del Context conectado al API
  const {
    equipos,
    unidades,
    cargando,
    errorPersistencia,
    consultarUnidades,
    registrarUnidad,
    cambiarEstado,
    actualizarEquipo
  } = useInventario();

  // Unidades completas obtenidas del endpoint protegido
  const [unidadesDetalle, setUnidadesDetalle] = useState([]);
  const [cargandoUnidades, setCargandoUnidades] = useState(true);
  const [errorUnidades, setErrorUnidades] = useState('');

  // Estados para las condiciones del préstamo
  const [duracion, setDuracion] = useState(7);
  const [autorizacion, setAutorizacion] = useState(true);
  const [renovacion, setRenovacion] = useState(false);
  const [penalidad, setPenalidad] = useState(15);

  // Estados del formulario de nueva unidad
  const [modalAbierto, setModalAbierto] = useState(false);
  const [nuevoCodigo, setNuevoCodigo] = useState('');
  const [nuevaUbicacion, setNuevaUbicacion] = useState('');
  const [nuevaObservacion, setNuevaObservacion] = useState('');

  // Estados del formulario de cambio de estado
  const [unidadSeleccionada, setUnidadSeleccionada] = useState(null);
  const [nuevoEstado, setNuevoEstado] = useState('');
  const [motivoCambio, setMotivoCambio] = useState('');

  // Estados para los errores y mensajes
  const [erroresUnidad, setErroresUnidad] = useState({});
  const [erroresEstado, setErroresEstado] = useState({});
  const [erroresCondiciones, setErroresCondiciones] = useState({});
  const [mensaje, setMensaje] = useState(location.state?.mensaje || '');
  const [guardando, setGuardando] = useState(false);

  // Buscar el equipo dentro del Context
  const equipo = equipos.find((actual) => {
    return actual.id === Number(id);
  });

  // Determinar la pestaña mediante la URL
  let pestana = 'unidades';

  if (location.pathname.endsWith('/condiciones')) {
    pestana = 'condiciones';

  } else if (location.hash === '#historial') {
    pestana = 'historial';
  }

  function clasePestana(nombre) {

    if (pestana === nombre) {
      return 'pb-2 border-b-2 border-primario text-primario';
    }

    return 'pb-2 text-gris';
  }

  // Cargar las condiciones almacenadas en PostgreSQL
  function cargarCondiciones(actual) {

    setDuracion(actual.duracion ?? 7);
    setAutorizacion(actual.autorizacion ?? true);
    setRenovacion(actual.renovacion ?? false);
    setPenalidad(actual.penalidad ?? 15);
    setErroresCondiciones({});
  }

  useEffect(() => {

    if (equipo) {
      cargarCondiciones(equipo);
    }

  }, [equipo]);

  // GET /api/equipos/:id/unidades
  // Consultar las unidades físicas y su historial
  useEffect(() => {

    let activo = true;

    setModalAbierto(false);
    setUnidadSeleccionada(null);

    async function cargarUnidades() {

      setCargandoUnidades(true);
      setErrorUnidades('');
      setUnidadesDetalle([]);

      try {

        const datos = await consultarUnidades(Number(id));

        if (activo) {
          setUnidadesDetalle(datos);
        }

      } catch (error) {

        if (activo) {
          setErrorUnidades(error.message);
        }

      } finally {

        if (activo) {
          setCargandoUnidades(false);
        }
      }
    }

    cargarUnidades();

    // Evitar actualizar el estado si salimos de la pantalla
    return () => {
      activo = false;
    };

  }, [id]);

  // Esperar a que terminen las consultas
  if (cargando || cargandoUnidades) {

    return (
      <PanelEncargado>
        <p>Cargando equipo y unidades...</p>
      </PanelEncargado>
    );
  }

  // Mostrar errores de conexión
  if (errorUnidades || (errorPersistencia && !equipo)) {

    return (
      <PanelEncargado>
        <p role="alert" className="text-peligro">
          {errorUnidades || errorPersistencia}
        </p>

        <Link to="/encargado/inventario">
          Volver al inventario
        </Link>
      </PanelEncargado>
    );
  }

  // Comprobar que exista el equipo
  if (!equipo) {

    return (
      <PanelEncargado>
        <h1 className="text-2xl mb-4">Equipo no encontrado</h1>

        <Link to="/encargado/inventario">
          Volver al inventario
        </Link>
      </PanelEncargado>
    );
  }

  // Utilizar las unidades completas devueltas por el API
  const unidadesEquipo = unidadesDetalle;

  // Reunir el historial de todas las unidades
  const historial = [];

  unidadesEquipo.forEach((unidad) => {

    if (unidad.historial) {

      unidad.historial.forEach((cambio) => {

        historial.push({
          ...cambio,
          codigo: unidad.codigo
        });
      });
    }
  });

  // Ordenar del cambio más reciente al más antiguo
  historial.sort((primero, segundo) => {
    return new Date(segundo.fecha) - new Date(primero.fecha);
  });

  let textoAutorizacion;

  if (autorizacion) {
    textoAutorizacion = 'Requiere la autorización del docente.';
  } else {
    textoAutorizacion = 'No requiere autorización adicional.';
  }

  let textoRenovacion;

  if (renovacion) {
    textoRenovacion = 'Admite renovación.';
  } else {
    textoRenovacion = 'No admite renovación.';
  }

  let descripcionCodigo = 'codigo-unidad-ayuda';

  if (erroresUnidad.codigo) {
    descripcionCodigo += ' codigo-unidad-error';
  }

  // Abrir el formulario de registro de unidad
  function abrirNuevaUnidad() {

    setNuevoCodigo('');
    setNuevaUbicacion('');
    setNuevaObservacion('');
    setErroresUnidad({});
    setModalAbierto(true);
  }

  // POST /api/equipos/:id/unidades
  async function guardarUnidad(evento) {

    evento.preventDefault();

    if (guardando) {
      return;
    }

    // Validaciones que ya utilizábamos en la P1
    const encontrados = validarUnidad(
      nuevoCodigo,
      nuevaUbicacion,
      unidades
    );

    setErroresUnidad(encontrados);

    if (Object.keys(encontrados).length > 0) {
      return;
    }

    setGuardando(true);

    try {

      // Enviar los datos mediante el Context
      const nuevaUnidad = await registrarUnidad(
        equipo.id,
        {
          codigo: nuevoCodigo.trim().toUpperCase(),
          ubicacion: nuevaUbicacion.trim(),
          observacion: nuevaObservacion.trim()
        }
      );

      // Mostrar la unidad que devolvió PostgreSQL
      setUnidadesDetalle((anteriores) => {
        return [...anteriores, nuevaUnidad];
      });

      setMensaje(
        `Unidad ${nuevaUnidad.codigo} registrada correctamente.`
      );

      setModalAbierto(false);

    } catch (error) {

      const campos = error.errores || {};

      setErroresUnidad({
        ...campos,
        codigo: campos.codigo || error.message
      });

    } finally {

      setGuardando(false);
    }
  }

  // Abrir el formulario de cambio de estado
  function abrirCambioEstado(unidad) {

    setUnidadSeleccionada(unidad);
    setNuevoEstado('');
    setMotivoCambio('');
    setErroresEstado({});
  }

  // PATCH /api/unidades/:codigo
  async function guardarCambioEstado(evento) {

    evento.preventDefault();

    if (guardando || !unidadSeleccionada) {
      return;
    }

    // Buscar la unidad seleccionada
    const actual = unidadesDetalle.find((unidad) => {
      return unidad.codigo === unidadSeleccionada.codigo;
    });

    const encontrados = {};

    // Validar las transiciones permitidas
    if (
      !actual ||
      !cambiosPermitidos(actual).includes(nuevoEstado)
    ) {
      encontrados.estado = 'Selecciona una transición permitida.';
    }

    // Validar el motivo obligatorio
    if (motivoCambio.trim() === '') {
      encontrados.motivo = 'Ingresa el motivo del cambio.';
    }

    setErroresEstado(encontrados);

    if (Object.keys(encontrados).length > 0) {
      return;
    }

    // Confirmar una baja definitiva
    if (nuevoEstado === 'Dada de baja') {

      const confirmada = window.confirm(
        `¿Dar de baja la unidad ${actual.codigo}? La baja es definitiva.`
      );

      if (!confirmada) {
        return;
      }
    }

    setGuardando(true);

    try {

      // El backend cambia el estado y registra el historial
      const actualizada = await cambiarEstado(
        actual.codigo,
        nuevoEstado,
        motivoCambio.trim()
      );

      // Actualizar la interfaz con la respuesta del backend
      setUnidadesDetalle((anteriores) => {

        return anteriores.map((unidad) => {

          if (unidad.codigo === actualizada.codigo) {
            return actualizada;
          }

          return unidad;
        });
      });

      setMensaje(
        `Estado de ${actual.codigo} actualizado a ${nuevoEstado}.`
      );

      setUnidadSeleccionada(null);

    } catch (error) {

      const campos = error.errores || {};

      setErroresEstado({
        ...campos,
        estado: campos.estado || error.message
      });

    } finally {

      setGuardando(false);
    }
  }

  // PUT /api/equipos/:id
  async function guardarCondiciones(evento) {

    evento.preventDefault();

    if (guardando) {
      return;
    }

    const encontrados = validarCondiciones(
      duracion,
      penalidad
    );

    setErroresCondiciones(encontrados);

    if (Object.keys(encontrados).length > 0) {
      return;
    }

    setGuardando(true);

    try {

      // Conservar los datos originales del equipo
      // y modificar las condiciones del préstamo
      await actualizarEquipo(equipo.id, {

        ...equipo,

        duracion: Number(duracion),
        autorizacion: autorizacion,
        renovacion: renovacion,
        penalidad: Number(penalidad)
      });

      setMensaje(
        'Condiciones del préstamo guardadas correctamente.'
      );

    } catch (error) {

      const campos = error.errores || {};

      setErroresCondiciones({
        duracion: campos.duracionDias,
        penalidad: campos.penalidadDiaria
      });

      setMensaje(error.message);

    } finally {

      setGuardando(false);
    }
  }

  return (
    <PanelEncargado>

      <p className="text-sm text-gris">
        Inventario / {equipo.categoria} / {equipo.nombre}
      </p>

      <h1 className="text-3xl font-semibold">
        {equipo.nombre}
      </h1>

      <div className="flex flex-wrap gap-4 my-3 text-primario">

        <Link
          to="/encargado/inventario"
          className="hover:underline"
        >
          ← Volver al inventario
        </Link>

        <Link
          to={`/encargado/equipo/${id}/editar`}
          className="hover:underline"
        >
          Editar equipo
        </Link>

        <Link
          to={`/equipos/${id}`}
          className="hover:underline"
        >
          Ver ficha pública
        </Link>

      </div>

      <p className="text-gris text-sm mb-6">
        {equipo.marca} · {equipo.modelo} · {unidadesEquipo.length} unidades registradas
      </p>

      {mensaje && (
        <p role="status" className="bg-primario-suave p-3 rounded mb-4">
          {mensaje}
        </p>
      )}

      {errorPersistencia && (
        <p role="alert" className="text-peligro mb-4">
          {errorPersistencia}
        </p>
      )}

      {/* Navegación entre las tres pestañas */}
      <nav
        aria-label="Secciones del equipo"
        className="flex flex-wrap gap-4 border-b border-borde mb-6"
      >

        <Link
          to={`/encargado/equipo/${id}`}
          className={clasePestana('unidades')}
        >
          Unidades
        </Link>

        <Link
          to={`/encargado/equipo/${id}/condiciones`}
          className={clasePestana('condiciones')}
        >
          Condiciones del préstamo
        </Link>

        <Link
          to={`/encargado/equipo/${id}#historial`}
          className={clasePestana('historial')}
        >
          Historial
        </Link>

      </nav>

      {/* PESTAÑA 1: UNIDADES FÍSICAS */}
      {pestana === 'unidades' && (

        <>

          <div className="flex justify-end mb-3">

            <button
              onClick={abrirNuevaUnidad}
              className="bg-primario text-white px-4 py-2 rounded"
            >
              Nueva unidad
            </button>

          </div>

          {unidadesEquipo.length === 0 && (

            <div className="bg-white border border-borde rounded text-center p-8">

              <h2 className="text-xl font-semibold">
                Este equipo aún no tiene unidades
              </h2>

              <p className="text-gris mt-2">
                Registra una unidad con su código de inventario.
              </p>

            </div>
          )}

          {unidadesEquipo.length > 0 && (

            <div className="overflow-x-auto">

              <table className="w-full bg-white border border-borde text-sm">

                <thead className="bg-gray-50 text-xs uppercase text-gris text-left">
                  <tr>
                    {[
                      'Código',
                      'Ubicación',
                      'Estado',
                      'Observaciones',
                      'Préstamo vigente',
                      'Acciones'
                    ].map((titulo) => (
                      <th key={titulo} className="p-3">{titulo}</th>
                    ))}
                  </tr>
                </thead>

                <tbody>

                  {unidadesEquipo.map((unidad) => (

                    <tr key={unidad.codigo} className="border-t border-borde">

                      <td className="p-3 font-mono font-semibold">
                        {unidad.codigo}
                      </td>

                      <td className="p-3 text-gris">
                        {unidad.ubicacion}
                      </td>

                      <td className="p-3">
                        <Etiqueta estado={unidad.estado} />
                      </td>

                      <td className="p-3 text-gris">
                        {unidad.observacion || '—'}
                      </td>

                      <td className="p-3 font-mono">
                        {unidad.prestamo || '—'}
                      </td>

                      <td className="p-3">

                        {cambiosPermitidos(unidad).length > 0 && (

                          <button
                            onClick={() => abrirCambioEstado(unidad)}
                            className="text-primario font-semibold"
                          >
                            Cambiar estado
                          </button>
                        )}

                        {unidad.estado === 'Dada de baja' && (
                          <span className="text-gris">
                            Baja definitiva
                          </span>
                        )}

                        {cambiosPermitidos(unidad).length === 0 &&
                          unidad.estado !== 'Dada de baja' && (

                            <span className="text-gris">
                              Unidad prestada o asignada a una solicitud
                            </span>
                          )}

                      </td>

                    </tr>
                  ))}

                </tbody>
              </table>

            </div>
          )}

        </>
      )}

      {/* PESTAÑA 2: CONDICIONES DEL PRÉSTAMO */}
      {pestana === 'condiciones' && (

        <div className="grid lg:grid-cols-2 gap-6">

          <form
            onSubmit={guardarCondiciones}
            noValidate
            className="bg-white border border-borde rounded p-6 space-y-4"
          >

            <CampoInventario
              id="duracion"
              etiqueta="Duración máxima (días)"
              error={erroresCondiciones.duracion}
            >

              <input
                id="duracion"
                type="number"
                min="1"
                step="1"
                value={duracion}
                onChange={(e) => setDuracion(e.target.value)}
                aria-invalid={Boolean(erroresCondiciones.duracion)}
                aria-describedby={erroresCondiciones.duracion && 'duracion-error'}
                className={campoClase}
              />

            </CampoInventario>

            <label className="block">

              <input
                type="checkbox"
                checked={autorizacion}
                onChange={(e) => setAutorizacion(e.target.checked)}
              />

              {' '}Requiere autorización del docente

            </label>

            <label className="block">

              <input
                type="checkbox"
                checked={renovacion}
                onChange={(e) => setRenovacion(e.target.checked)}
              />

              {' '}Admite renovación

            </label>

            <CampoInventario
              id="penalidad"
              etiqueta="Penalidad por día (S/)"
              error={erroresCondiciones.penalidad}
            >

              <input
                id="penalidad"
                type="number"
                min="0"
                step="0.01"
                value={penalidad}
                onChange={(e) => setPenalidad(e.target.value)}
                aria-invalid={Boolean(erroresCondiciones.penalidad)}
                aria-describedby={erroresCondiciones.penalidad && 'penalidad-error'}
                className={campoClase}
              />

            </CampoInventario>

            <div className="flex flex-wrap gap-3">

              <button
                type="button"
                onClick={() => {

                  cargarCondiciones(equipo);

                  setMensaje(
                    'Se recuperaron las últimas condiciones guardadas.'
                  );
                }}
                className="border border-primario text-primario px-4 py-2 rounded"
              >
                Descartar
              </button>

              <button
                type="submit"
                disabled={guardando}
                className="bg-primario text-white px-4 py-2 rounded disabled:opacity-40"
              >
                {guardando ? 'Guardando...' : 'Guardar condiciones'}
              </button>

            </div>

          </form>

          <div className="bg-primario-suave rounded p-6">

            <h2 className="text-xs font-semibold uppercase text-gris">
              Vista previa para el estudiante
            </h2>

            <p className="mt-2">
              Préstamo de hasta {duracion || '—'} días calendario.
              {' '}{textoAutorizacion}
              {' '}{textoRenovacion}
              {' '}El retraso genera una penalidad de S/ {penalidad || '0'} por día.
            </p>

          </div>

        </div>
      )}

      {/* PESTAÑA 3: HISTORIAL DE CAMBIOS */}
      {pestana === 'historial' && (

        <div className="bg-white border border-borde rounded p-6">

          <h2 className="text-xl font-semibold mb-4">
            Historial de cambios de estado
          </h2>

          {historial.length === 0 && (

            <p className="text-gris">
              Aún no hay cambios de estado registrados.
              Los cambios nuevos aparecerán aquí.
            </p>
          )}

          {historial.length > 0 && (

            <ul className="space-y-4">

              {historial.map((cambio, indice) => (

                <li
                  key={`${cambio.codigo}-${cambio.fecha}-${indice}`}
                  className="border-b border-borde pb-3"
                >

                  <p className="font-mono text-sm">

                    {cambio.codigo} ·{' '}

                    {new Date(cambio.fecha).toLocaleString('es-PE', {
                      timeZone: 'America/Lima'
                    })}

                  </p>

                  <p>
                    {cambio.anterior} → {cambio.nuevo}
                  </p>

                  <p className="text-gris">
                    Motivo: {cambio.motivo}
                  </p>

                </li>
              ))}

            </ul>
          )}

        </div>
      )}

      {/* MODAL: REGISTRAR NUEVA UNIDAD */}
      {modalAbierto && (

        <ModalInventario
          titulo="Nueva unidad"
          onCerrar={() => {
            if (!guardando) setModalAbierto(false);
          }}
        >

          <form
            onSubmit={guardarUnidad}
            noValidate
            className="space-y-4"
          >

            <CampoInventario
              id="codigo-unidad"
              etiqueta="Código de inventario"
              error={erroresUnidad.codigo}
            >

              <input
                autoFocus
                id="codigo-unidad"
                value={nuevoCodigo}
                onChange={(e) => setNuevoCodigo(e.target.value)}
                placeholder="INV-OSC-0047"
                aria-invalid={Boolean(erroresUnidad.codigo)}
                aria-describedby={descripcionCodigo}
                className={`${campoClase} font-mono`}
              />

              <p
                id="codigo-unidad-ayuda"
                className="text-xs text-gris mt-1"
              >
                Formato INV-XXX-0000. Usa tres letras y cuatro números.
                El código debe ser único en el inventario.
              </p>

            </CampoInventario>

            <CampoInventario
              id="ubicacion"
              etiqueta="Ubicación"
              error={erroresUnidad.ubicacion}
            >

              <input
                id="ubicacion"
                value={nuevaUbicacion}
                onChange={(e) => setNuevaUbicacion(e.target.value)}
                aria-invalid={Boolean(erroresUnidad.ubicacion)}
                aria-describedby={erroresUnidad.ubicacion && 'ubicacion-error'}
                className={campoClase}
              />

            </CampoInventario>

            <CampoInventario
              id="observacion"
              etiqueta="Observaciones (opcional)"
              error={erroresUnidad.observacion}
            >

              <textarea
                id="observacion"
                value={nuevaObservacion}
                onChange={(e) => setNuevaObservacion(e.target.value)}
                className={campoClase}
              />

            </CampoInventario>

            <div className="flex justify-end gap-3">

              <button
                type="button"
                disabled={guardando}
                onClick={() => setModalAbierto(false)}
                className="border border-primario text-primario px-4 py-2 rounded"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={guardando}
                className="bg-primario text-white px-4 py-2 rounded disabled:opacity-40"
              >
                {guardando ? 'Guardando...' : 'Guardar unidad'}
              </button>

            </div>

          </form>

        </ModalInventario>
      )}

      {/* MODAL: CAMBIAR ESTADO DE UNIDAD */}
      {unidadSeleccionada && (

        <ModalInventario
          titulo="Cambiar estado"
          onCerrar={() => {
            if (!guardando) setUnidadSeleccionada(null);
          }}
        >

          <p className="text-sm mb-4">
            Unidad: <b>{unidadSeleccionada.codigo}</b>
            {' · '}Estado actual: {unidadSeleccionada.estado}
          </p>

          <form
            onSubmit={guardarCambioEstado}
            noValidate
            className="space-y-4"
          >

            <CampoInventario
              id="nuevo-estado"
              etiqueta="Nuevo estado"
              error={erroresEstado.estado}
            >

              <select
                autoFocus
                id="nuevo-estado"
                value={nuevoEstado}
                onChange={(e) => setNuevoEstado(e.target.value)}
                aria-invalid={Boolean(erroresEstado.estado)}
                aria-describedby={erroresEstado.estado && 'nuevo-estado-error'}
                className={campoClase}
              >

                <option value="">Seleccionar estado</option>

                {cambiosPermitidos(unidadSeleccionada).map((estado) => (

                  <option key={estado}>
                    {estado}
                  </option>
                ))}

              </select>

            </CampoInventario>

            <CampoInventario
              id="motivo"
              etiqueta="Motivo del cambio"
              error={erroresEstado.motivo}
            >

              <textarea
                id="motivo"
                value={motivoCambio}
                onChange={(e) => setMotivoCambio(e.target.value)}
                aria-invalid={Boolean(erroresEstado.motivo)}
                aria-describedby={erroresEstado.motivo && 'motivo-error'}
                className={campoClase}
              />

            </CampoInventario>

            {nuevoEstado === 'Dada de baja' && (

              <p className="text-peligro text-sm">
                La baja es definitiva.
                Se pedirá confirmación antes de guardarla.
              </p>
            )}

            <div className="flex justify-end gap-3">

              <button
                type="button"
                disabled={guardando}
                onClick={() => setUnidadSeleccionada(null)}
                className="border border-primario text-primario px-4 py-2 rounded"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={guardando}
                className="bg-primario text-white px-4 py-2 rounded disabled:opacity-40"
              >
                {guardando ? 'Guardando...' : 'Guardar cambio'}
              </button>

            </div>

          </form>

        </ModalInventario>
      )}

    </PanelEncargado>
  );
}
