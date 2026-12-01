import { Navigate, Outlet } from 'react-router-dom';
import { useCuenta } from '../context/CuentaContext';

export default function RutaProtegida({ roles }) {

    const { usuario, cargando } = useCuenta();

    if (cargando) {
        return <p className="p-8">Cargando sesión...</p>;
    }

    if (!usuario) {
        return <Navigate to="/login" replace />;
    }

    if (!roles.includes(usuario.rol)) {
        return <Navigate to="/acceso-denegado" replace />;
    }

    return <Outlet />;
}