import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import PanelEncargado from '../../components/PanelEncargado';
import Etiqueta from '../../components/Etiqueta';
import Paginacion from '../../components/Paginacion';
import { api, consulta, avisarCambioEncargado } from '../../api/cliente';
import { ESTADOS_SOLICITUD, haceTiempo } from '../../api/formato';
import { mostrarFecha } from '../../utils/prestamos';

export default function Bandeja() {
  // Datos que vienen del API
  const [solicitudes, setSolicitudes] = useState([]);
  const [conteos, setConteos] = useState({});
  const [equipos, setEquipos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(null);
  const [version, setVersion] = useState(0); // al cambiarla se vuelve a pedir la lista

  // Filtros
  const [filtro, setFiltro] = useState('ENVIADA');
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('');
  const [equipoFiltro, setEquipoFiltro] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [pagina, setPagina] = useState(1);

  // Modales
  const [aprobando, setAprobando] = useState(null); // solicitud del modal de aprobar
  const [disponibles, setDisponibles] = useState(null); // null = cargando unidades
  const [rechazando, setRechazando] = useState(null); // solicitud del modal de rechazar
  const [unidad, setUnidad] = useState('');
  const [motivo, setMotivo] = useState('');
  const [causa, setCausa] = useState('Penalidad pendiente');
  const [autorizacion, setAutorizacion] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [enviando, setEnviando] = useState(false);
  const aprobandoActual = useRef('');

  // Catálogos para los filtros: equipos (HU-2) y categorías (HU-2).
  useEffect(() => {
    async function cargarCatalogos() {
      try {
        const [listaEquipos, listaCategorias] = await Promise.all([api('/equipos'), api('/catalogos/categorias')]);
        setEquipos(listaEquipos);
        setCategorias(listaCategorias.map((c) => c.nombre));
      } catch {
        // Sin catálogos los filtros quedan vacíos, pero la bandeja sigue funcionando.
      }
    }
    cargarCatalogos();
  }, []);

  // La lista se vuelve a pedir cuando cambia un filtro (la búsqueda espera a que termines de escribir).
  useEffect(() => {
    let vigente = true;
    const espera = setTimeout(async () => {
      setCargando(true);
      try {
        const ruta = '/encargado/solicitudes' + consulta({ estado: filtro, buscar: busqueda.trim(), equipoId: equipoFiltro, categoria, desde, hasta });
        const datos = await api(ruta);
        if (!vigente) return;
        setSolicitudes(datos.solicitudes);
        setConteos(datos.conteos);
        setErrorCarga(null);
      } catch (error) {
        if (vigente) setErrorCarga(error);
      } finally {
        if (vigente) setCargando(false);
      }
    }, 250);
    return () => { vigente = false; clearTimeout(espera); };
  }, [filtro, busqueda, equipoFiltro, categoria, desde, hasta, version]);

  function recargar() {
    setVersion((v) => v + 1);
    avisarCambioEncargado();
  }

  async function abrirAprobacion(solicitud) {
    aprobandoActual.current = solicitud.codigo;
    setAprobando(solicitud);
    setUnidad('');
    setAutorizacion(false);
    setMensaje('');
    setDisponibles(null);
    try {
      const datos = await api('/encargado/solicitudes/' + solicitud.codigo + '/unidades');
      if (aprobandoActual.current === solicitud.codigo) setDisponibles(datos.unidades);
    } catch (error) {
      if (aprobandoActual.current !== solicitud.codigo) return;
      setMensaje(error.message);
      setDisponibles([]);
    }
  }
  function cerrarAprobacion() {
    aprobandoActual.current = '';
    setAprobando(null);
  }

  async function aprobar() {
    if (enviando) return;
    if (!unidad) { setMensaje('Selecciona la unidad que se asignará.'); return; }
    setEnviando(true);
    try {
      await api('/encargado/solicitudes/' + aprobando.codigo + '/aprobar', {
        metodo: 'PATCH',
        cuerpo: { unidadCodigo: unidad, autorizacionDocente: autorizacion },
      });
      cerrarAprobacion();
      setMensaje('Solicitud aprobada y unidad asignada.');
      recargar();
    } catch (error) {
      setMensaje(error.message);
    } finally {
      setEnviando(false);
    }
  }

  async function rechazar() {
    if (enviando) return;
    if (!motivo.trim()) { setMensaje('Escribe el detalle del rechazo.'); return; }
    setEnviando(true);
    try {
      await api('/encargado/solicitudes/' + rechazando.codigo + '/rechazar', {
        metodo: 'PATCH',
        cuerpo: { motivo: causa + ': ' + motivo.trim() },
      });
      setRechazando(null);
      setMotivo('');
      setMensaje('Solicitud rechazada. El estudiante puede consultar el motivo.');
      recargar();
    } catch (error) {
      setMensaje(error.message);
    } finally {
      setEnviando(false);
    }
  }

  function tieneDeuda(solicitud) {
    return solicitud.deuda > 0;
  }
  function claseFiltro(estado) {
    if (filtro === estado) return 'border-primario bg-primario-suave';
    return 'border-borde bg-white';
  }
  function claseFila(solicitud) {
    if (tieneDeuda(solicitud)) return 'bg-red-50';
    return '';
  }
  function claseCarrera(solicitud) {
    if (tieneDeuda(solicitud)) return 'text-peligro';
    return 'text-gris';
  }
  function descripcionEstudiante(solicitud) {
    if (solicitud.deuda > 0) return solicitud.carrera + ' · Deuda S/ ' + solicitud.deuda.toFixed(2);
    return solicitud.carrera;
  }
  function claseUnidad(codigo) {
    if (unidad === codigo) return 'border-primario bg-primario-suave';
    return 'border-borde';
  }

  let total = 0;
  for (const estado of Object.keys(ESTADOS_SOLICITUD)) total += conteos[estado] || 0;
  const paginas = Math.max(1, Math.ceil(solicitudes.length / 8));
  const paginaActual = Math.min(pagina, paginas);
  const visibles = solicitudes.slice((paginaActual - 1) * 8, paginaActual * 8);

  if (errorCarga && solicitudes.length === 0) {
    return (
      <PanelEncargado>
        <h1 className="text-3xl font-semibold mb-4">Bandeja de solicitudes</h1>
        <p role="alert" className="bg-red-50 border-l-4 border-peligro p-3 mb-3">{errorCarga.message}</p>
        {errorCarga.sinSesion
          ? <p>Inicia sesión como encargado para ver las solicitudes. <Link to="/login" className="text-primario underline">Ir a iniciar sesión</Link></p>
          : <button onClick={() => setVersion((v) => v + 1)} className="border border-primario text-primario px-4 py-2 rounded">Reintentar</button>}
      </PanelEncargado>
    );
  }

  return (
    <PanelEncargado>
      <h1 className="text-3xl font-semibold">Bandeja de solicitudes</h1>
      <p className="text-gris text-sm mb-4">{total} solicitudes{cargando && ' · actualizando…'}</p>

      <div className="flex flex-wrap gap-2 mb-4">
        {Object.entries(ESTADOS_SOLICITUD).map(([estado, etiqueta]) => (
          <button
            key={estado}
            onClick={() => { setFiltro(estado); setPagina(1); }}
            className={'border rounded px-4 py-2 text-sm ' + claseFiltro(estado)}
          >
            {etiqueta}s <b className="font-mono">{conteos[estado] || 0}</b>
          </button>
        ))}
      </div>

      <div className="bg-red-50 border-l-4 border-peligro p-3 text-sm mb-4">
        <b>Aviso de deuda pendiente.</b>{' '}
        {solicitudes.filter((s) => tieneDeuda(s)).length} solicitudes de esta lista corresponden a estudiantes con deuda.
        <Link
          to="/encargado/historial"
          className="ml-2 text-primario underline font-semibold"
        >
          Ver historial
        </Link>
      </div>

      {mensaje && <p role="status" className="bg-primario-suave p-3 mb-4">{mensaje}</p>}
      <div className="flex flex-wrap gap-3 mb-4">
        <input
          aria-label="Buscar solicitudes"
          placeholder="Estudiante, curso o equipo"
          value={busqueda}
          onChange={(e) => { setBusqueda(e.target.value); setPagina(1); }}
          className="border border-borde rounded px-3 py-2"
        />
        <select
          aria-label="Categoría"
          value={categoria}
          onChange={(e) => { setCategoria(e.target.value); setPagina(1); }}
          className="border border-borde rounded px-3 py-2"
        ><option value="">Todas las categorías</option>{categorias.map((c) => <option key={c}>{c}</option>)}</select>
        <select
          aria-label="Equipo"
          value={equipoFiltro}
          onChange={(e) => { setEquipoFiltro(e.target.value); setPagina(1); }}
          className="border border-borde rounded px-3 py-2"
        ><option value="">Todos los equipos</option>{equipos.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}</select>
        <label className="text-sm">Desde <input
          aria-label="Desde"
          type="date"
          value={desde}
          onChange={(e) => { setDesde(e.target.value); setPagina(1); }}
          className="border border-borde rounded px-3 py-2"
        /></label>
        <label className="text-sm">Hasta <input
          aria-label="Hasta"
          type="date"
          value={hasta}
          onChange={(e) => { setHasta(e.target.value); setPagina(1); }}
          className="border border-borde rounded px-3 py-2"
        /></label>
        <button
          onClick={() => { setBusqueda(''); setCategoria(''); setEquipoFiltro(''); setDesde(''); setHasta(''); setFiltro(''); setPagina(1); }}
          className="text-primario underline"
        >Limpiar filtros</button>
      </div>
      <p className="text-sm text-gris mb-3">{solicitudes.length} coincidencias</p>
      <div className="overflow-x-auto"><table className="w-full bg-white border border-borde text-sm">
        <thead className="bg-gray-50 text-xs uppercase text-gris text-left">
          <tr>
            <th className="p-3">Solicitante</th>
            <th className="p-3">Equipo</th>
            <th className="p-3">Fechas</th>
            <th className="p-3">Motivo</th>
            <th className="p-3">Antigüedad</th>
            <th className="p-3">Estado</th>
            <th className="p-3">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {visibles.map((s) => (
            <tr key={s.codigo} className={'border-t border-borde ' + claseFila(s)}>
              <td className="p-3">
                <Link to={`/encargado/historial/${s.estudianteId}`} className="text-primario underline">{s.estudiante}</Link>
                <p className={'text-xs ' + claseCarrera(s)}>{descripcionEstudiante(s)}</p>
              </td>
              <td className="p-3">{s.equipo}</td>
              <td className="p-3 font-mono">{mostrarFecha(s.inicio)} → {mostrarFecha(s.fin)}</td>
              <td className="p-3 text-gris">{s.motivo}</td>
              <td className="p-3 font-mono">{haceTiempo(s.creada)}</td>
              <td className="p-3"><Etiqueta estado={ESTADOS_SOLICITUD[s.estado]} /></td>
              <td className="p-3">
                {s.estado === 'ENVIADA' && (
                  <div className="flex gap-2">
                    <button onClick={() => abrirAprobacion(s)} className="bg-primario text-white px-3 py-1 rounded">Aprobar</button>
                    <button onClick={() => { setRechazando(s); setMotivo(''); setMensaje(''); }} className="border border-peligro text-peligro px-3 py-1 rounded">Rechazar</button>
                  </div>
                )}
                {s.estado === 'APROBADA' && <Link to={`/encargado/entrega/${s.codigo}`} className="text-primario">Registrar entrega</Link>}
                {(s.estado === 'ENTREGADA' || s.estado === 'DEVUELTA') && <Link to={`/encargado/constancia/${s.codigo}`} className="text-primario underline">Ver constancia</Link>}
                {s.estado === 'RECHAZADA' && <button onClick={() => setMensaje(s.motivoRechazo || 'No cumplía las condiciones del préstamo.')} className="text-primario underline">Ver motivo</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table></div>
      {cargando && visibles.length === 0 && <p className="bg-white p-6 text-center">Cargando solicitudes…</p>}
      {!cargando && visibles.length === 0 && <p className="bg-white p-6 text-center">No hay solicitudes con esos filtros.</p>}
      <Paginacion pagina={paginaActual} paginas={paginas} onCambiar={setPagina} />

      {/* Modal aprobar */}
      {aprobando && (
        <div className="fixed inset-0 bg-black/40 grid place-items-center">
          <div className="bg-white rounded p-6 w-full max-w-md">
            <h2 className="text-xl font-semibold">Aprobar solicitud</h2>
            <p className="text-sm text-gris mb-4">{aprobando.estudiante} · {aprobando.equipo} · {mostrarFecha(aprobando.inicio)} → {mostrarFecha(aprobando.fin)}</p>
            <p className="text-xs font-semibold uppercase mb-2">Unidad a asignar</p>
            {disponibles === null && <p className="text-gris">Buscando unidades disponibles…</p>}
            {disponibles && disponibles.map((actual) => {
              const u = actual.codigo;
              return (
              <label
                key={u}
                className={'flex gap-2 border rounded px-3 py-2 mb-2 font-mono ' + claseUnidad(u)}
              >
                <input type="radio" checked={unidad === u} onChange={() => setUnidad(u)} /> {u}
              </label>
            ); })}
            {disponibles && disponibles.length === 0 && <p className="text-peligro">No hay unidades disponibles en ese rango.</p>}
            {tieneDeuda(aprobando) && <p className="text-peligro">El estudiante tiene una deuda de S/ {aprobando.deuda.toFixed(2)}. <Link to={`/encargado/historial/${aprobando.estudianteId}`} className="underline">Ver historial</Link></p>}
            {aprobando.requiereAutorizacion && <label className="block my-3"><input type="checkbox" checked={autorizacion} onChange={(e) => setAutorizacion(e.target.checked)} /> Recibí la autorización del docente.</label>}
            {mensaje && <p role="alert" className="text-peligro">{mensaje}</p>}
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={cerrarAprobacion} className="border border-primario text-primario px-4 py-2 rounded">Cancelar</button>
              <button onClick={aprobar} disabled={enviando} className="bg-primario text-white px-4 py-2 rounded disabled:opacity-50">{enviando ? 'Aprobando…' : 'Aprobar y asignar'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal rechazar */}
      {rechazando && (
        <div className="fixed inset-0 bg-black/40 grid place-items-center">
          <div className="bg-white rounded p-6 w-full max-w-md">
            <h2 className="text-xl font-semibold">Rechazar solicitud</h2>
            <p className="text-sm text-gris mb-4">{rechazando.estudiante} · {rechazando.equipo}</p>
            <select
              aria-label="Motivo del rechazo"
              value={causa}
              onChange={(e) => setCausa(e.target.value)}
              className="w-full border border-borde rounded px-3 py-2 mb-3"
            >
              <option>Penalidad pendiente</option>
              <option>Sin unidades disponibles</option>
              <option>Falta autorización del docente</option>
            </select>
            <textarea
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              maxLength={250}
              placeholder="Detalle (lo verá el estudiante)"
              className="w-full border border-borde rounded px-3 py-2 mb-3"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setRechazando(null)} className="border border-primario text-primario px-4 py-2 rounded">Cancelar</button>
              {mensaje && <p role="alert" className="text-peligro">{mensaje}</p>}
              <button onClick={rechazar} disabled={enviando} className="bg-peligro text-white px-4 py-2 rounded disabled:opacity-50">{enviando ? 'Rechazando…' : 'Rechazar'}</button>
            </div>
          </div>
        </div>
      )}
    </PanelEncargado>
  );
}
