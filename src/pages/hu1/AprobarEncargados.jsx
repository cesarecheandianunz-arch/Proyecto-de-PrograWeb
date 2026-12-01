import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Pagina from '../../components/Pagina';
import PanelEncargado from '../../components/PanelEncargado';
import Error from './Error';
import { useCuenta } from '../../context/CuentaContext';
import { apiFetch } from '../../utils/api';

// HU-1 · Aprobación de encargados (solo el jefe de laboratorio)
//   GET   /api/encargados?estado=PENDIENTE   → lista
//   PATCH /api/encargados/:id { estado }     → aprobar (ACTIVA) o rechazar (RECHAZADA)
const PESTANAS = [
  { estado: 'PENDIENTE', titulo: 'Pendientes' },
  { estado: 'ACTIVA', titulo: 'Aprobados' },
  { estado: 'RECHAZADA', titulo: 'Rechazados' },
];

const ESTILO_ESTADO = {
  PENDIENTE: 'bg-amber-50 text-alerta border-amber-300',
  ACTIVA: 'bg-green-50 text-exito border-green-300',
  RECHAZADA: 'bg-red-50 text-peligro border-red-300',
};

export default function AprobarEncargados() {
  const { usuario, cargando } = useCuenta();
  if (cargando) return <Pagina tipo="publico"><p className="text-gris">Cargando…</p></Pagina>;
  if (!usuario) {
    return (
      <Pagina tipo="publico">
        <div className="max-w-md mx-auto bg-white border border-borde rounded p-8 mt-8 text-center">
          <h1 className="text-2xl font-semibold mb-2">Inicia sesión</h1>
          <p className="text-gris mb-4">Esta página es solo para el jefe de laboratorio.</p>
          <Link to="/login" className="inline-block bg-primario text-white px-4 py-2 rounded">Ir al inicio de sesión</Link>
        </div>
      </Pagina>
    );
  }
  if (usuario.rol !== 'JEFE') return <Error codigo={403} />;
  return <ListaEncargados />;
}

function ListaEncargados() {
  const [estado, setEstado] = useState('PENDIENTE');
  const [encargados, setEncargados] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [procesando, setProcesando] = useState('');

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    setError('');
    apiFetch('/encargados?estado=' + estado)
      .then((lista) => { if (!cancelado) setEncargados(lista); })
      .catch((err) => { if (!cancelado) setError(err.status ? err.message : 'No se pudo conectar con el servidor.'); })
      .finally(() => { if (!cancelado) setCargando(false); });
    return () => { cancelado = true; }; // evita actualizar si se cambió de pestaña antes de responder
  }, [estado]);

  async function cambiarEstado(encargado, nuevoEstado) {
    setProcesando(encargado.id);
    setMensaje('');
    setError('');
    try {
      await apiFetch('/encargados/' + encargado.id, { method: 'PATCH', body: { estado: nuevoEstado } });
      // Sale de la lista actual porque ya no tiene este estado
      setEncargados((lista) => lista.filter((e) => e.id !== encargado.id));
      setMensaje(`${encargado.nombre} fue ${nuevoEstado === 'ACTIVA' ? 'aprobado' : 'rechazado'}.`);
    } catch (err) {
      setError(err.status ? err.message : 'No se pudo conectar con el servidor.');
    } finally {
      setProcesando('');
    }
  }

  return (
    <PanelEncargado>
      <h1 className="text-3xl font-semibold mb-2">Aprobación de encargados</h1>
      <p className="text-gris mb-6">Los encargados nuevos no pueden iniciar sesión hasta que los apruebes.</p>

      <div className="flex gap-2 mb-4" role="tablist">
        {PESTANAS.map((p) => (
          <button
            key={p.estado}
            role="tab"
            aria-selected={estado === p.estado}
            onClick={() => { setEstado(p.estado); setMensaje(''); }}
            className={'px-4 py-2 rounded text-sm border ' + (estado === p.estado ? 'bg-primario text-white border-primario' : 'border-borde text-gris bg-white')}
          >
            {p.titulo}
          </button>
        ))}
      </div>

      {mensaje && <p role="status" className="bg-green-50 border border-green-300 text-exito p-3 rounded mb-4">{mensaje}</p>}
      {error && <p role="alert" className="bg-red-50 border border-red-300 text-peligro p-3 rounded mb-4">{error}</p>}

      <div className="bg-white border border-borde rounded overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-gris border-b border-borde">
            <tr>
              <th className="p-3">Encargado</th>
              <th className="p-3">Correo</th>
              <th className="p-3">Almacén</th>
              <th className="p-3">Anexo</th>
              <th className="p-3">Estado</th>
              {estado !== 'RECHAZADA' && <th className="p-3 text-right">Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {cargando && <tr><td colSpan="6" className="p-6 text-center text-gris">Cargando…</td></tr>}
            {!cargando && encargados.length === 0 && (
              <tr><td colSpan="6" className="p-6 text-center text-gris">No hay encargados en esta lista.</td></tr>
            )}
            {!cargando && encargados.map((e) => (
              <tr key={e.id} className="border-b border-borde last:border-0">
                <td className="p-3 font-semibold">{e.nombre}</td>
                <td className="p-3">{e.correo}</td>
                <td className="p-3">{e.almacen || '—'}</td>
                <td className="p-3 font-mono">{e.anexo || '—'}</td>
                <td className="p-3">
                  <span className={'text-xs border px-2 py-1 rounded ' + ESTILO_ESTADO[e.estado]}>{e.estado}</span>
                </td>
                {estado !== 'RECHAZADA' && (
                  <td className="p-3">
                    <div className="flex justify-end gap-2">
                      {e.estado === 'PENDIENTE' && (
                        <button
                          onClick={() => cambiarEstado(e, 'ACTIVA')}
                          disabled={procesando === e.id}
                          className="bg-primario text-white px-3 py-1 rounded disabled:opacity-60"
                        >
                          Aprobar
                        </button>
                      )}
                      <button
                        onClick={() => cambiarEstado(e, 'RECHAZADA')}
                        disabled={procesando === e.id}
                        className="border border-peligro text-peligro px-3 py-1 rounded disabled:opacity-60"
                      >
                        {e.estado === 'ACTIVA' ? 'Desactivar' : 'Rechazar'}
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PanelEncargado>
  );
}
