import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Pagina from '../../components/Pagina';
import { correoInstitucional, passwordValida } from '../../utils/cuenta';
import { apiFetch } from '../../utils/api';

// Recuperar contraseña en 3 pasos:
// 1. Pedir el enlace (POST /api/recuperaciones)  2. Revisar el correo
// 3. Abrir el enlace del correo (/recuperar?token=...) y guardar la nueva (PATCH /api/recuperaciones/:token)
export default function Recuperar() {
  const [parametros] = useSearchParams();
  const token = parametros.get('token') || '';
  const [paso, setPaso] = useState(token ? 3 : 1);
  const [correo, setCorreo] = useState('');
  const [nueva, setNueva] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const navigate = useNavigate();

  async function enviar() {
    if (!correoInstitucional(correo)) { setError('Ingresa un correo institucional válido.'); return; }
    setError('');
    setEnviando(true);
    try {
      await apiFetch('/recuperaciones', { method: 'POST', body: { correo } });
      setPaso(2);
    } catch (err) {
      setError(err.status ? (err.errores.correo || err.message) : 'No se pudo conectar con el servidor.');
    } finally {
      setEnviando(false);
    }
  }

  async function guardar() {
    if (!passwordValida(nueva)) { setError('Mínimo ocho caracteres, una mayúscula y un número.'); return; }
    if (nueva !== confirmar) { setError('Las contraseñas no coinciden.'); return; }
    setError('');
    setEnviando(true);
    try {
      await apiFetch('/recuperaciones/' + encodeURIComponent(token), { method: 'PATCH', body: { nueva, confirmar } });
      navigate('/login', { state: { mensaje: 'Contraseña actualizada. Ya puedes iniciar sesión.' } });
    } catch (err) {
      setError(err.status ? (err.errores.nueva || err.errores.confirmar || err.message) : 'No se pudo conectar con el servidor.');
    } finally {
      setEnviando(false);
    }
  }

  function clasePaso(numero) {
    if (numero === paso) return 'bg-primario text-white';
    return 'border border-borde text-gris';
  }

  return (
    <Pagina tipo="publico">
      <div className="max-w-md mx-auto bg-white border border-borde rounded p-8 mt-8">
        <div className="flex gap-2 mb-6">
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className={'w-7 h-7 rounded-full grid place-items-center text-sm ' + clasePaso(n)}
            >
              {n}
            </span>
          ))}
        </div>

        {error && <p role="alert" className="text-peligro mb-4">{error}</p>}
        {paso === 1 && (
          <>
            <h1 className="text-2xl font-semibold">Recupera tu acceso</h1>
            <p className="text-gris mb-4">Te enviaremos un enlace para crear una contraseña nueva.</p>
            <label className="block text-xs font-semibold uppercase mb-1">Correo institucional</label>
            <input
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              className="w-full border border-borde rounded px-3 py-2 mb-4"
              placeholder="nombre@aloe.ulima.edu.pe"
            />
            <button onClick={enviar} disabled={enviando} className="w-full bg-primario text-white py-2 rounded disabled:opacity-60">{enviando ? 'Enviando…' : 'Enviar enlace'}</button>
            <Link to="/login" className="block text-center text-primario text-sm mt-4">Volver al inicio de sesión</Link>
          </>
        )}

        {paso === 2 && (
          <div className="text-center">
            <p className="text-3xl">✉</p>
            <h1 className="text-2xl font-semibold">Revisa tu correo</h1>
            <p className="text-gris mb-4">Si {correo} está registrado, te llegará un enlace que vence en 30 minutos.</p>
            <Link to="/login" className="block text-center text-primario text-sm">Volver al inicio de sesión</Link>
          </div>
        )}

        {paso === 3 && (
          <>
            <h1 className="text-2xl font-semibold mb-4">Nueva contraseña</h1>
            <label className="block text-xs font-semibold uppercase mb-1">Nueva contraseña</label>
            <input type="password" value={nueva} onChange={(e) => setNueva(e.target.value)} className="w-full border border-borde rounded px-3 py-2 mb-2" />
            <p className="text-sm text-gris mb-4">Mínimo ocho caracteres, una mayúscula y un número.</p>
            <label className="block text-xs font-semibold uppercase mb-1">Confirmar contraseña</label>
            <input
              type="password"
              value={confirmar}
              onChange={(e) => setConfirmar(e.target.value)}
              className="w-full border border-borde rounded px-3 py-2 mb-4"
            />
            <button onClick={guardar} disabled={enviando} className="block text-center w-full bg-primario text-white py-2 rounded disabled:opacity-60">{enviando ? 'Guardando…' : 'Guardar contraseña'}</button>
          </>
        )}
      </div>
    </Pagina>
  );
}
