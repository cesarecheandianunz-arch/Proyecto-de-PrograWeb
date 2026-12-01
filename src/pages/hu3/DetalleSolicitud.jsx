import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import Pagina from '../../components/Pagina';
import Etiqueta from '../../components/Etiqueta';
import { useCuenta } from '../../context/CuentaContext';
import { apiFetch } from '../../utils/api';
import { ESTADOS_SOLICITUD } from '../../api/formato';
import { mostrarFecha } from '../../utils/prestamos';

// HU-3 · Detalle de una solicitud: GET /api/solicitudes/:codigo (solo si es del estudiante de la sesión)
export default function DetalleSolicitud() {
  const { codigo } = useParams();
  const { usuario } = useCuenta();
  const [solicitud, setSolicitud] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!usuario) { setCargando(false); return undefined; }
    let cancelado = false;
    setCargando(true);
    apiFetch('/solicitudes/' + encodeURIComponent(codigo))
      .then((datos) => { if (!cancelado) setSolicitud({ ...datos.solicitud, estado: ESTADOS_SOLICITUD[datos.solicitud.estado] || datos.solicitud.estado }); })
      .catch((err) => { if (!cancelado) setError(err.status === 404 ? 'Solicitud no encontrada para este estudiante' : err.message || 'No se pudo conectar con el servidor.'); })
      .finally(() => { if (!cancelado) setCargando(false); });
    return () => { cancelado = true; };
  }, [codigo, usuario]);

  const conPrestamo = solicitud && (solicitud.estado === 'Entregada' || solicitud.estado === 'Devuelta');

  return (
    <Pagina tipo="estudiante">
      <Link to="/mis-solicitudes" className="text-primario underline">← Mis solicitudes</Link>
      {!usuario && <p className="my-6">Inicia sesión para ver esta solicitud. <Link to="/login" className="text-primario underline">Ir al inicio de sesión</Link></p>}
      {usuario && cargando && <p className="text-gris my-6">Cargando…</p>}
      {usuario && !cargando && !solicitud && <h1 className="text-2xl my-6">{error}</h1>}
      {solicitud && <article className="bg-white border border-borde rounded p-6 mt-4 space-y-3">
        <h1 className="text-2xl font-semibold">Solicitud {solicitud.codigo}</h1>
        <Etiqueta estado={solicitud.estado} />
        <p><b>Equipo:</b> {solicitud.equipo}</p>
        <p><b>Curso:</b> {solicitud.curso}</p>
        <p><b>Fechas:</b> {mostrarFecha(solicitud.inicio)} → {mostrarFecha(solicitud.fin)}</p>
        <p><b>Unidad:</b> {solicitud.unidad || 'Se asigna cuando el encargado la aprueba'}</p>
        <p><b>Motivo:</b> {solicitud.motivo}</p>
        {solicitud.estado === 'Rechazada' && <p className="bg-red-50 p-3"><b>Motivo del rechazo:</b> {solicitud.motivoRechazo || 'No cumplía las condiciones del préstamo.'}</p>}
        {conPrestamo && <Link className="inline-block text-primario underline" to={`/mis-solicitudes/${codigo}/constancia`}>Ver constancia de entrega</Link>}
      </article>}
    </Pagina>
  );
}
