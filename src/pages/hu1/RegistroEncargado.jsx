import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Pagina from '../../components/Pagina';
import { validarRegistro } from '../../utils/cuenta';
import { apiFetch } from '../../utils/api';

const ALMACENES_LOCALES = ['Almacén H-102', 'Almacén N-005', 'Laboratorio de Electrónica H-210'];

export default function RegistroEncargado() {
  const [almacenes, setAlmacenes] = useState(ALMACENES_LOCALES);
  const [enviando, setEnviando] = useState(false);
  // GET /api/catalogos/almacenes (si falla, quedan los almacenes locales)
  useEffect(() => {
    apiFetch('/catalogos/almacenes').then(setAlmacenes).catch(() => {});
  }, []);
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [almacen, setAlmacen] = useState('Almacén H-102');
  const [anexo, setAnexo] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [confirmar, setConfirmar] = useState('');
  const [errores, setErrores] = useState({});
  async function registrar() {
    const encontrados = validarRegistro({ nombres, apellidos, correo, password, confirmar, almacen }, 'encargado');
    setErrores(encontrados);
    setEnviado(false);
    if (Object.keys(encontrados).length > 0) return;
    setEnviando(true);
    try {
      // POST /api/encargados → la cuenta queda PENDIENTE hasta que el jefe la apruebe
      await apiFetch('/encargados', { method: 'POST', body: { nombres, apellidos, correo, password, confirmar, almacen, anexo } });
      setEnviado(true);
    } catch (err) {
      setErrores(err.status ? { ...err.errores, general: Object.keys(err.errores).length ? '' : err.message } : { general: 'No se pudo conectar con el servidor.' });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Pagina tipo="publico">
      <div className="max-w-3xl mx-auto bg-white border border-borde rounded p-8">
        <h1 className="text-2xl font-semibold">Registro de encargado de almacén</h1>
        <p className="text-gris mb-6">El alta queda pendiente hasta que el jefe de laboratorio la apruebe. Solo correos @ulima.edu.pe.</p>

        {enviado && (
          <p className="bg-green-50 border border-green-300 text-exito p-3 rounded mb-4">
            Registro enviado para {nombres} {apellidos}. Queda en estado «Pendiente de aprobación».
          </p>
        )}

        {errores.general && <p role="alert" className="text-peligro">{errores.general}</p>}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase mb-1">Nombres</label>
            <input value={nombres} onChange={(e) => setNombres(e.target.value)} className="w-full border border-borde rounded px-3 py-2" />
              {errores.nombres && <p role="alert" className="text-peligro text-sm">{errores.nombres}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase mb-1">Apellidos</label>
            <input value={apellidos} onChange={(e) => setApellidos(e.target.value)} className="w-full border border-borde rounded px-3 py-2" />
              {errores.apellidos && <p role="alert" className="text-peligro text-sm">{errores.apellidos}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase mb-1">Correo institucional</label>
            <input
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="nombre@ulima.edu.pe"
              className="w-full border border-borde rounded px-3 py-2"
            />
              {errores.correo && <p role="alert" className="text-peligro text-sm">{errores.correo}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase mb-1">Contraseña</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border border-borde rounded px-3 py-2" />
              {errores.password && <p role="alert" className="text-peligro text-sm">{errores.password}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase mb-1">Confirmar contraseña</label>
            <input type="password" value={confirmar} onChange={(e) => setConfirmar(e.target.value)} className="w-full border border-borde rounded px-3 py-2" />
            {errores.confirmar && <p role="alert" className="text-peligro text-sm">{errores.confirmar}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase mb-1">Almacén asignado</label>
            <select value={almacen} onChange={(e) => setAlmacen(e.target.value)} className="w-full border border-borde rounded px-3 py-2">
              {almacenes.map((a) => <option key={a}>{a}</option>)}
            </select>
            {errores.almacen && <p role="alert" className="text-peligro text-sm">{errores.almacen}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase mb-1">Anexo telefónico</label>
            <input value={anexo} onChange={(e) => setAnexo(e.target.value)} className="w-full border border-borde rounded px-3 py-2 font-mono" />
            {errores.anexo && <p role="alert" className="text-peligro text-sm">{errores.anexo}</p>}
          </div>
        </div>

        <p className="bg-amber-50 border border-amber-300 text-sm p-3 rounded mt-6">
          La cuenta se crea en estado «Pendiente de aprobación». Hasta entonces no podrá aprobar solicitudes.
        </p>

        <div className="flex justify-end gap-2 mt-6">
          <Link to="/" className="border border-primario text-primario px-4 py-2 rounded">Cancelar</Link>
          <button onClick={registrar} disabled={enviando} className="bg-primario text-white px-4 py-2 rounded disabled:opacity-60">{enviando ? 'Enviando…' : 'Registrar encargado'}</button>
        </div>
      </div>
    </Pagina>
  );
}
