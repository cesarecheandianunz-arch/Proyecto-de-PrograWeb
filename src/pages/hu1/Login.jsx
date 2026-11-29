import { useState } from 'react';
import { useNavigate, Link, useSearchParams, useLocation } from 'react-router-dom';
import Pagina from '../../components/Pagina';
import { useCuenta } from '../../context/CuentaContext';
import { correoInstitucional } from '../../utils/cuenta';

export default function Login() {
  const [parametros] = useSearchParams();
  const location = useLocation();
  const { iniciarSesion } = useCuenta();
  const [correo, setCorreo] = useState(parametros.get('correo') || '');
  const [password, setPassword] = useState('');
  const [recordarme, setRecordarme] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const navigate = useNavigate();

  async function ingresar() {
    if (correo === '' || password === '') {
      setError('Completa tu correo y contraseña.');
      return;
    }
    if (!correoInstitucional(correo)) { setError('Ingresa un correo institucional válido.'); return; }
    setError('');
    setEnviando(true);
    try {
      // POST /api/auth/login → guarda el token y el usuario en CuentaContext
      const usuario = await iniciarSesion(correo, password, recordarme);
      const destino = { ESTUDIANTE: '/catalogo', ENCARGADO: '/encargado/inventario', JEFE: '/encargado/aprobaciones' };
      navigate(destino[usuario.rol] || '/');
    } catch (err) {
      setError(err.status ? err.message : 'No se pudo conectar con el servidor. Intenta otra vez.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Pagina tipo="publico">
      <div className="max-w-md mx-auto bg-white border border-borde rounded p-8 mt-8">
        <h1 className="text-2xl font-semibold">Inicia sesión</h1>
        {location.state?.mensaje && <p role="status" className="bg-primario-suave p-3 my-3">{location.state.mensaje}</p>}
        <p className="text-gris mb-6">Usa tu correo institucional para solicitar y seguir tus préstamos.</p>

        {error && <p className="bg-red-50 border border-red-300 text-peligro text-sm p-3 rounded mb-4">{error}</p>}

        <label className="block text-xs font-semibold uppercase mb-1">Correo institucional</label>
        <input
          className="w-full border border-borde rounded px-3 py-2 mb-4"
          placeholder="tucorreo@aloe.ulima.edu.pe"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
        />

        <label className="block text-xs font-semibold uppercase mb-1">Contraseña</label>
        <input
          type="password"
          className="w-full border border-borde rounded px-3 py-2 mb-4"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <div className="flex justify-between text-sm mb-4">
          <label><input type="checkbox" checked={recordarme} onChange={(e) => setRecordarme(e.target.checked)} /> Recordarme</label>
          <Link to="/recuperar" className="text-primario">¿Olvidaste tu contraseña?</Link>
        </div>

        <button onClick={ingresar} disabled={enviando} className="w-full bg-primario text-white py-2 rounded disabled:opacity-60">{enviando ? 'Ingresando…' : 'Ingresar'}</button>
        <p className="text-center text-sm text-gris mt-4">
          ¿No tienes cuenta? <Link to="/registro" className="text-primario">Crear cuenta</Link>
        </p>
      </div>
    </Pagina>
  );
}
