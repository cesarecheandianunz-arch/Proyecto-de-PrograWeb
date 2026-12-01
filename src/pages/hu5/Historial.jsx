
import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import PanelEncargado from '../../components/PanelEncargado';
import { mostrarFecha } from '../../utils/prestamos';

export default function Historial() {
  const { estudianteId } = useParams();
  const navigate = useNavigate();

  const [estudiantes, setEstudiantes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  async function cargarHistorial() {
    setCargando(true);
    setError('');

    try {
      const response = await fetch('/api/encargado/historial', {
        credentials: 'include'
      });

      const datos = await response.json();

      if (!response.ok) {
        throw new Error(datos.error || 'No se pudo cargar el historial.');
      }

      setEstudiantes(datos.estudiantes || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarHistorial();
  }, []);

  if (cargando) {
    return (
      <PanelEncargado>
        <p>Cargando historial...</p>
      </PanelEncargado>
    );
  }

  if (error && estudiantes.length === 0) {
    return (
      <PanelEncargado>
        <p role="alert" className="text-peligro">{error}</p>
        <p>Comprueba que hayas iniciado sesión como encargado.</p>
      </PanelEncargado>
    );
  }

  // useParams devuelve un String.
// PostgreSQL devuelve el ID del estudiante como Int.
const registro = estudianteId
    ? estudiantes.find(e => e.estudiante.id === Number(estudianteId))
    : estudiantes[0];

  if (!registro) {
    return (
      <PanelEncargado>
        <p>No se encontró el estudiante solicitado.</p>
        <Link to="/encargado/historial" className="underline">
          Volver al historial
        </Link>
      </PanelEncargado>
    );
  }

  const estudiante = registro.estudiante;
  const prestamos = registro.prestamos || [];
  const resumen = registro.resumen;
  const deuda = Number(resumen.deuda || 0);

  const historial = prestamos.map(p => ({
    codigo: p.codigo,
    equipo: (p.unidad?.equipo?.nombre || 'Equipo') +
      ' · ' + p.unidadCodigo,
    entrega: mostrarFecha(p.fechaEntrega),
    devolucion: p.devolucion
      ? mostrarFecha(p.devolucion.fecha)
      : 'Pendiente',
    retraso: p.devolucion
      ? p.devolucion.diasRetraso + ' d'
      : '—',
    penalidad: p.devolucion
      ? 'S/ ' + Number(p.devolucion.penalidad).toFixed(2)
      : '—'
  }));

  async function registrarPago() {
    if (deuda <= 0) return;

    if (!window.confirm(
      '¿Registrar el pago de S/ ' + deuda.toFixed(2) + '?'
    )) return;

    try {
      const response = await fetch('/api/encargado/pagos', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          estudianteId: estudiante.id,
          monto: deuda,
          nota: 'Pago total de penalidad'
        })
      });

      const datos = await response.json();

      if (!response.ok) {
        throw new Error(datos.error || 'No se pudo registrar el pago.');
      }

      await cargarHistorial();
      setMensaje('Pago registrado correctamente.');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <PanelEncargado>
      <p className="text-sm text-gris mb-1">
        Usuarios / Estudiantes / {estudiante.nombre}
      </p>

      <label className="block text-sm my-4">
        Consultar estudiante
        <select
          value={estudiante.id}
          onChange={e => {
            navigate('/encargado/historial/' + e.target.value);
            setMensaje('');
          }}
          className="border border-borde rounded p-2 ml-3"
        >
          {estudiantes.map(e => (
            <option key={e.estudiante.id} value={e.estudiante.id}>
              {e.estudiante.nombre}
            </option>
          ))}
        </select>
      </label>

      <div className="flex flex-wrap justify-between items-end gap-4 mb-4">
        <div>
          <h1 className="text-3xl font-semibold">
            {estudiante.nombre}
          </h1>
          <p className="text-gris text-sm">
            {estudiante.carrera || 'Carrera no registrada'} ·
            {' '}{estudiante.ciclo ?? '—'} ciclo · {estudiante.correo}
          </p>
        </div>

        <button
          type="button"
          onClick={registrarPago}
          disabled={deuda === 0}
          className="border border-primario text-primario disabled:opacity-50 px-4 py-2 rounded"
        >
          Registrar pago
        </button>
      </div>

      {mensaje && (
        <p className="bg-green-50 border border-green-200 p-3 mb-4">
          {mensaje}
        </p>
      )}

      {error && (
        <p role="alert" className="bg-red-50 text-peligro p-3 mb-4">
          {error}
        </p>
      )}

      {deuda > 0 && (
        <div className="bg-red-50 border-l-4 border-peligro p-4 mb-6">
          Deuda pendiente: S/ {deuda.toFixed(2)}
        </div>
      )}

      <div className="grid md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-borde rounded p-4">
          <p className="text-xs uppercase text-gris">Préstamos</p>
          <p className="text-3xl font-semibold">
            {resumen.totalPrestamos}
          </p>
        </div>

        <div className="bg-white border border-borde rounded p-4">
          <p className="text-xs uppercase text-gris">Retrasos</p>
          <p className="text-3xl font-semibold text-peligro">
            {resumen.retrasos}
          </p>
        </div>

        <div className="bg-white border border-borde rounded p-4">
          <p className="text-xs uppercase text-gris">Deuda</p>
          <p className="text-3xl font-semibold text-alerta">
            S/ {deuda.toFixed(2)}
          </p>
        </div>

        <div className="bg-white border border-borde rounded p-4">
          <p className="text-xs uppercase text-gris">Estado de deuda</p>
          <p className="font-semibold">
            {deuda > 0 ? 'Con deuda' : 'Sin deuda'}
          </p>
        </div>
      </div>

      <div className="bg-white border border-borde rounded overflow-x-auto">
        <table className="w-full text-sm min-w-[800px]">
          <thead className="bg-gray-50 text-xs uppercase text-gris text-left">
            <tr>
              <th className="p-3">Préstamo</th>
              <th className="p-3">Equipo y unidad</th>
              <th className="p-3">Entrega</th>
              <th className="p-3">Devolución</th>
              <th className="p-3">Retraso</th>
              <th className="p-3">Penalidad</th>
            </tr>
          </thead>

          <tbody>
            {historial.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-gris">
                  Este estudiante aún no tiene préstamos.
                </td>
              </tr>
            )}

            {historial.map(h => (
              <tr key={h.codigo} className="border-t border-borde">
                <td className="p-3 font-mono font-semibold">{h.codigo}</td>
                <td className="p-3">{h.equipo}</td>
                <td className="p-3">{h.entrega}</td>
                <td className="p-3">{h.devolucion}</td>
                <td className="p-3">{h.retraso}</td>
                <td className="p-3">{h.penalidad}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PanelEncargado>
  );
}
