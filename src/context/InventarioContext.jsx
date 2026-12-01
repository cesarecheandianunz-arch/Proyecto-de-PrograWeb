
import { createContext, useContext, useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';

const InventarioContext = createContext();

// Convertir los estados de Prisma a los nombres
// que utilizamos en las pantallas de la P1.
const estados = {
    DISPONIBLE: 'Disponible',
    PRESTADA: 'Prestada',
    MANTENIMIENTO: 'Mantenimiento',
    BAJA: 'Dada de baja'
};

// Conversión inversa: React -> Backend
export const estadosAPI = {
    Disponible: 'DISPONIBLE',
    Prestada: 'PRESTADA',
    Mantenimiento: 'MANTENIMIENTO',
    'Dada de baja': 'BAJA'
};

// Adaptar los datos devueltos por Prisma
// para no modificar todo el diseño anterior.
function adaptarEquipo(equipo) {

    return {
        ...equipo,
        categoria: equipo.categoria.nombre,
        duracion: equipo.duracionDias,
        autorizacion: equipo.requiereAutorizacion,
        renovacion: equipo.permiteRenovacion,
        penalidad: Number(equipo.penalidadDiaria)
    };
}

// Adaptar las unidades y su historial
export function adaptarUnidad(unidad, equipoId) {

    return {
        ...unidad,
        equipoId: unidad.equipoId ?? equipoId,
        estado: estados[unidad.estado],
        prestamo: unidad.prestamos?.[0]?.codigo || '—',

        historial: (unidad.historial || []).map((cambio) => {
            return {
                ...cambio,
                anterior: estados[cambio.anterior],
                nuevo: estados[cambio.nuevo]
            };
        })
    };
}

// Convertir los campos del formulario de React
// en los campos que espera nuestro Controller.
export function datosParaAPI(equipo) {

    return {
        nombre: equipo.nombre,
        marca: equipo.marca,
        modelo: equipo.modelo,
        descripcion: equipo.descripcion || '',
        categoriaId: Number(equipo.categoriaId),
        fotografias: equipo.fotografias || [],
        accesorios: equipo.accesorios || [],
        requiereAutorizacion: equipo.autorizacion ?? true,
        permiteRenovacion: equipo.renovacion ?? false,
        duracionDias: Number(equipo.duracion ?? 7),
        penalidadDiaria: Number(equipo.penalidad ?? 15)
    };
}

export function InventarioProvider({ children }) {

    // Estados de React: información cargada desde el API.
    const [equipos, setEquipos] = useState([]);
    const [unidades, setUnidades] = useState([]);
    const [categorias, setCategorias] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [errorPersistencia, setErrorPersistencia] = useState('');

    // GET /api/equipos
    // GET /api/catalogos/categorias
    async function recargarInventario() {

        try {

            const datos = await apiFetch('/equipos');
            const listaCategorias = await apiFetch(
                '/catalogos/categorias'
            );

            setEquipos(datos.map(adaptarEquipo));

            // Reunir las unidades públicas de cada equipo.
            const listaUnidades = [];

            for (const equipo of datos) {

                for (const unidad of equipo.unidades) {

                    listaUnidades.push(
                        adaptarUnidad(unidad, equipo.id)
                    );
                }
            }

            setUnidades(listaUnidades);
            setCategorias(listaCategorias);
            setErrorPersistencia('');

        } catch (error) {

            setErrorPersistencia(
                'No se pudo actualizar el inventario: ' +
                error.message
            );

        } finally {

            setCargando(false);
        }
    }

    // useEffect: cargar los datos al iniciar React.
    useEffect(() => {

        recargarInventario();

        // Actualizar cuando otra HU informa de un cambio.
        window.addEventListener(
            'resumen-encargado',
            recargarInventario
        );

        return () => {
            window.removeEventListener(
                'resumen-encargado',
                recargarInventario
            );
        };

    }, []);

    // POST: registrar equipo en PostgreSQL.
    async function registrarEquipo(datos) {

        const equipo = await apiFetch('/equipos', {
            method: 'POST',
            body: datosParaAPI(datos)
        });

        await recargarInventario();

        return equipo;
    }

    // PUT: actualizar un equipo.
    async function actualizarEquipo(id, datos) {

        const equipo = await apiFetch(`/equipos/${id}`, {
            method: 'PUT',
            body: datosParaAPI(datos)
        });

        await recargarInventario();

        return equipo;
    }

    // DELETE: eliminar un equipo y sus unidades.
    async function eliminarEquipoAPI(id) {

        await apiFetch(`/equipos/${id}`, {
            method: 'DELETE'
        });

        await recargarInventario();
    }

    // GET protegido: unidades completas e historial.
    async function consultarUnidades(id) {

        const datos = await apiFetch(
            `/equipos/${id}/unidades`
        );

        return datos.map((unidad) => adaptarUnidad(unidad, id));
    }

    // POST: registrar una unidad física.
    async function registrarUnidad(id, datos) {

        const unidad = await apiFetch(
            `/equipos/${id}/unidades`,
            {
                method: 'POST',
                body: datos
            }
        );

        await recargarInventario();

        return adaptarUnidad(unidad, id);
    }

    // PATCH: cambiar estado y almacenar el historial.
    async function cambiarEstado(codigo, estado, motivo) {

        const unidad = await apiFetch(
            `/unidades/${encodeURIComponent(codigo)}`,
            {
                method: 'PATCH',
                body: {
                    estado: estadosAPI[estado],
                    motivo: motivo
                }
            }
        );

        await recargarInventario();

        return adaptarUnidad(unidad, unidad.equipoId);
    }

    // Los conteos ya vienen calculados desde nuestro backend.
    const equiposConConteo = equipos;

    return (

        <InventarioContext.Provider value={{

            equipos,
            unidades,
            categorias,
            equiposConConteo,
            cargando,
            errorPersistencia,

            // Compatibilidad temporal con las otras HU.
            setEquipos,
            setUnidades,

            recargarInventario,
            registrarEquipo,
            actualizarEquipo,
            eliminarEquipoAPI,
            consultarUnidades,
            registrarUnidad,
            cambiarEstado

        }}>
            {children}
        </InventarioContext.Provider>
    );
}

export function useInventario() {

    return useContext(InventarioContext);
}
