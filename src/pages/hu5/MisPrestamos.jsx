
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Pagina from '../../components/Pagina';
import { useCuenta } from '../../context/CuentaContext';
import { apiFetch } from '../../utils/api';
import { mostrarFecha } from '../../utils/prestamos';

export default function MisPrestamos() {
  const { usuario } = useCuenta();
  const [prestamos, setPrestamos] = useState([]);
  const [deuda, setDeuda] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  async function cargar() {
    setCargando(true);
    try {
      const datos = await apiFetch('/historial');
      setPrestamos(datos.prestamos || []);
      setDeuda(Number(datos.resumen?.deuda || 0));
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
  if (!usuario) {
    setCargando(false);
    return;
  }

  cargar();
}, [usuario?.id]);

  async function renovar(codigo) {
    if (!window.confirm('¿Confirmas la renovación del préstamo ' + codigo + '?')) {
      return;
    }

    setGuardando(codigo);
    setError('');
    setMensaje('');

    try {
      const datos = await apiFetch(
        '/prestamos/' + encodeURIComponent(codigo) + '/renovacion',
        { method: 'POST' }
      );

      setMensaje(
        'Renovación registrada. Nuevo vencimiento: ' +
        mostrarFecha(datos.prestamo.fin)
      );

      await cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando('');
    }
  }

  const hoy = new Date().toLocaleDateString('sv-SE', {
    timeZone: 'America/Lima'
  });

  return (
    <Pagina tipo="estudiante">
      <h1 className="text-3xl font-semibold mb-2">Mis préstamos</h1>
      <p className="text-gris mb-4">
        Consulta tus préstamos y solicita su renovación.
      </p>

      <Link to="/mis-solicitudes" className="text-primario underline">
        Volver a mis solicitudes
      </Link>

      {mensaje && (
        <p className="bg-green-50 border border-green-200 p-3 my-4">
          {mensaje}
        </p>
      )}

      {error && (
        <p className="bg-red-50 text-peligro p-3 my-4">
          {error}
        </p>
      )}

      {cargando && <p className="my-4">Cargando préstamos...</p>}

      {!cargando && (
        <>
          <p className="my-5 font-semibold">
            Deuda pendiente: S/ {deuda.toFixed(2)}
          </p>

          {prestamos.length === 0 && !error && (
            <p>No tienes préstamos registrados.</p>
          )}

          <div className="overflow-x-auto">
            <table className="w-full bg-white border border-borde text-sm">
              <thead>
                <tr>
                  <th className="p-3 text-left">Código</th>
                  <th className="p-3 text-left">Equipo</th>
                  <th className="p-3 text-left">Vencimiento</th>
                  <th className="p-3 text-left">Estado</th>
                  <th className="p-3 text-left">Acción</th>
                </tr>
              </thead>

              <tbody>
                {prestamos.map(p => {
                  const equipo = p.solicitud?.equipo;
                  const renovado = (p.renovaciones || []).length > 0;
                  const puedeRenovar =
                    p.estado === 'ACTIVO' &&
                    equipo?.permiteRenovacion === true &&
                    !renovado &&
                    (p.fin || '').slice(0, 10) >= hoy &&
                    deuda === 0;

                  return (
                    <tr key={p.codigo} className="border-t border-borde">
                      <td className="p-3 font-mono">{p.codigo}</td>
                      <td className="p-3">{equipo?.nombre || 'Equipo'}</td>
                      <td className="p-3">{mostrarFecha(p.fin)}</td>
                      <td className="p-3">{p.estado}</td>
                      <td className="p-3">
                        <button
                          type="button"
                          disabled={!puedeRenovar || guardando !== ''}
                          onClick={() => renovar(p.codigo)}
                          className="bg-primario text-white px-4 py-2 rounded disabled:opacity-40"
                        >
                          {guardando === p.codigo
                            ? 'Renovando...'
                            : renovado ? 'Ya renovado' : 'Renovar'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Pagina>
  );
}
