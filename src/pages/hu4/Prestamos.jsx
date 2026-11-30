import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PanelEncargado from '../../components/PanelEncargado';
import Renovacion from '../hu5/Renovacion';
import { api, consulta, avisarCambioEncargado } from '../../api/cliente';
import { mostrarFecha } from '../../utils/prestamos';

// Indicador de vencimiento: rojo si está vencido, amarillo si vence hoy, verde si falta
function Vencimiento({ dias }) {
  if (dias < 0) return <span className="bg-peligro text-white font-mono text-xs px-2 py-1 rounded">{-dias} d de retraso</span>;
  if (dias === 0) return <span className="border border-acento text-alerta font-mono text-xs px-2 py-1 rounded">vence hoy</span>;
  return <span className="border border-green-300 text-exito font-mono text-xs px-2 py-1 rounded">vence en {dias} d</span>;
}

function Tabla({ titulo, filas, color, onRenovar }) {
  return (
    <section className="mb-8">
      <h2 className={'text-xs font-semibold uppercase mb-2 ' + color}>{titulo} · {filas.length}</h2>
      {filas.length === 0 && <p className="bg-white p-4 text-gris">No hay préstamos en este grupo.</p>}
      <div className="overflow-x-auto"><table className="w-full bg-white border border-borde text-sm">
        <thead className="bg-gray-50 text-xs uppercase text-gris text-left">
          <tr>
            <th className="p-3">Préstamo</th>
            <th className="p-3">Unidad</th>
            <th className="p-3">Estudiante</th>
            <th className="p-3">Vencimiento</th>
            <th className="p-3">Estado</th>
            <th className="p-3">Acción</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((p) => (
            <tr key={p.codigo} className="border-t border-borde">
              <td className="p-3 font-mono font-semibold">{p.codigo}</td>
              <td className="p-3 font-mono">{p.unidad}</td>
              <td className="p-3"><Link to={`/encargado/historial/${p.estudianteId}`} className="underline">{p.estudiante}</Link></td>
              <td className="p-3 font-mono">{p.vence}</td>
              <td className="p-3"><Vencimiento dias={p.dias} /></td>
              <td className="p-3 text-primario">
                <Link
                  to={`/encargado/devolucion/${p.codigo}`}
                  className="text-primario"
                >
                  Registrar devolución
                </Link>

                <Link to={`/encargado/constancia/${p.codigo}`} className="block text-primario underline">Ver constancia</Link>
                {p.dias >= 0 && (
                  <button
                    type="button"
                    onClick={() => onRenovar(p)}
                    className="ml-3 text-primario"
                  >
                    Renovar
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </section>
  );
}

export default function Prestamos() {
  const [prestamoRenovar, setPrestamoRenovar] = useState(null);
  const [lista, setLista] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(null);
  const [version, setVersion] = useState(0); // al cambiarla se vuelve a pedir la lista
  const [parametros] = useSearchParams();
  const [busqueda, setBusqueda] = useState('');
  const [mensaje, setMensaje] = useState('');
  const soloVencidos = parametros.get('estado') === 'vencidos';

  // Los préstamos vigentes vienen del API; los días y el vencimiento ya llegan calculados.
  useEffect(() => {
    let vigente = true;
    async function cargar() {
      setCargando(true);
      try {
        const datos = await api('/encargado/prestamos' + consulta({ estado: 'ACTIVO', vencidos: soloVencidos ? 'true' : '' }));
        if (!vigente) return;
        setLista(datos.prestamos);
        setErrorCarga(null);
      } catch (error) {
        if (vigente) setErrorCarga(error);
      } finally {
        if (vigente) setCargando(false);
      }
    }
    cargar();
    return () => { vigente = false; };
  }, [soloVencidos, version]);

  let prestamos = lista.map((p) => ({ ...p, vence: mostrarFecha(p.fin) }));
  if (busqueda.trim()) prestamos = prestamos.filter((p) => (p.codigo + ' ' + p.unidad + ' ' + p.estudiante).toLowerCase().includes(busqueda.trim().toLowerCase()));
  const vencidos = prestamos.filter((p) => p.dias < 0);
  const hoy = prestamos.filter((p) => p.dias === 0);
  const enCurso = prestamos.filter((p) => p.dias > 0);

  // La renovación la implementa HU-5 en el API. Si esa ruta aún no está lista, se muestra su mensaje.
  async function renovar(codigo) {
    return api('/prestamos/' + encodeURIComponent(codigo) + '/renovacion', { metodo: 'POST' });
  }
  async function confirmarRenovacion() {
    try {
      await renovar(prestamoRenovar.codigo);
      setMensaje('Renovación registrada. Nueva fecha: ' + mostrarFecha(prestamoRenovar.finRenovado) + '.');
      setPrestamoRenovar(null);
      setVersion((v) => v + 1);
      avisarCambioEncargado();
    } catch (error) {
      setMensaje(error.message);
    }
  }

  if (errorCarga && lista.length === 0) {
    return (
      <PanelEncargado>
        <h1 className="text-3xl font-semibold mb-4">Préstamos vigentes</h1>
        <p role="alert" className="bg-red-50 border-l-4 border-peligro p-3 mb-3">{errorCarga.message}</p>
        {errorCarga.sinSesion
          ? <p>Inicia sesión como encargado. <Link to="/login" className="text-primario underline">Ir a iniciar sesión</Link></p>
          : <button onClick={() => setVersion((v) => v + 1)} className="border border-primario text-primario px-4 py-2 rounded">Reintentar</button>}
      </PanelEncargado>
    );
  }

  return (
    <PanelEncargado>
      <h1 className="text-3xl font-semibold">Préstamos vigentes</h1>
      <p className="text-gris text-sm mb-6">{prestamos.length} préstamos activos · {hoy.length} vence hoy · {vencidos.length} vencidos{cargando && ' · actualizando…'}</p>
      {mensaje && <p role="status" className="bg-primario-suave p-3 mb-4">{mensaje}</p>}
      <input
        aria-label="Buscar préstamos"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        placeholder="Código de préstamo, unidad o estudiante"
        className="w-full border border-borde rounded px-3 py-2 mb-4"
      />
      <Link to="/encargado/prestamos" className="inline-block text-primario underline mb-4">Ver todos los préstamos vigentes</Link>
      <Tabla
        titulo="Vencidos"
        filas={vencidos}
        color="text-peligro"
        onRenovar={setPrestamoRenovar}
      />

      <Tabla
        titulo="Vencen hoy"
        filas={hoy}
        color="text-alerta"
        onRenovar={setPrestamoRenovar}
      />

      <Tabla
        titulo="En curso"
        filas={enCurso}
        color="text-texto"
        onRenovar={setPrestamoRenovar}
      />
      {prestamoRenovar && (
        <Renovacion
          prestamo={prestamoRenovar.codigo}
          equipo={prestamoRenovar.equipo}
          unidad={prestamoRenovar.unidad}
          fechaActual={mostrarFecha(prestamoRenovar.fin)}
          fechaNueva={mostrarFecha(prestamoRenovar.finRenovado)}
          admiteRenovacion={prestamoRenovar.admiteRenovacion}
          haySolicitudEnEspera={prestamoRenovar.motivoNoRenovar !== ''}
          motivoBloqueo={prestamoRenovar.motivoNoRenovar}
          onClose={() => setPrestamoRenovar(null)}
          onConfirm={confirmarRenovacion}
        />
      )}
    </PanelEncargado>
  );
}
