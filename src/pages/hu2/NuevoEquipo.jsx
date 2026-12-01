
import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import PanelEncargado from '../../components/PanelEncargado';
import CampoInventario from '../../components/CampoInventario';
import FotoEquipo from '../../components/FotoEquipo';
import SelectorFotos from '../../components/SelectorFotos';
import { useInventario } from '../../context/InventarioContext.jsx';
import { normalizarTexto, validarEquipo } from './inventarioUtils';

const campoClase = 'w-full border border-borde rounded px-3 py-2';

export default function NuevoEquipo() {

  // Obtener el ID cuando ingresamos a editar
  const { id } = useParams();
  const navigate = useNavigate();

  // Funciones y datos proporcionados por el Context
  const {
    equipos,
    categorias: categoriasBD,
    cargando,
    errorPersistencia,
    registrarEquipo,
    actualizarEquipo
  } = useInventario();

  // Categorías obtenidas desde PostgreSQL
  const categorias = categoriasBD.map((categoria) => {
    return categoria.nombre;
  });

  // Identificar si estamos creando o editando
  const editando = id !== undefined;

  const equipoActual = equipos.find((equipo) => {
    return equipo.id === Number(id);
  });

  // Estados del formulario
  const [nombre, setNombre] = useState('');
  const [categoria, setCategoria] = useState('');
  const [marca, setMarca] = useState('');
  const [modelo, setModelo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [accesorio, setAccesorio] = useState('');
  const [accesorios, setAccesorios] = useState([]);
  const [fotosTexto, setFotosTexto] = useState('');
  const [fotosArchivo, setFotosArchivo] = useState([]);
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState('');
  const [guardando, setGuardando] = useState(false);

  const claveBorrador = `hu2-borrador-${id || 'nuevo'}`;

  // Separar las fotografías ingresadas mediante enlaces
  const fotosEnlaces = fotosTexto.split('\n').map((url) => {
    return url.trim();
  }).filter((url) => {
    return url !== '';
  });

  const fotografias = [...fotosArchivo, ...fotosEnlaces];

  let titulo = 'Nuevo equipo';
  let textoBoton = 'Guardar equipo';

  if (editando) {
    titulo = 'Editar equipo';
    textoBoton = 'Guardar cambios';
  }

  // Cargar los datos de un equipo existente o de un borrador
  function cargarDatos(datos = {}) {

    setNombre(datos.nombre || '');
    setCategoria(datos.categoria || '');
    setMarca(datos.marca || '');
    setModelo(datos.modelo || '');
    setDescripcion(datos.descripcion || '');

    if (Array.isArray(datos.accesorios)) {
      setAccesorios(datos.accesorios);
    } else {
      setAccesorios([]);
    }

    if (Array.isArray(datos.fotografias)) {

      setFotosArchivo(
        datos.fotografias.filter((foto) => {
          return foto.startsWith('data:image/');
        })
      );

      setFotosTexto(
        datos.fotografias.filter((foto) => {
          return !foto.startsWith('data:image/');
        }).join('\n')
      );

    } else {
      setFotosTexto('');
      setFotosArchivo([]);
    }

    setAccesorio(datos.accesorio || '');
    setErrores({});
    setMensaje('');
  }

  // Cargar la información cuando llega desde el API
  useEffect(() => {
    cargarDatos(equipoActual);
  }, [equipoActual, id]);

  // Construir un objeto con los datos del formulario
  function obtenerDatos() {
    return {
      nombre: nombre.trim(),
      categoria,
      marca: marca.trim(),
      modelo: modelo.trim(),
      descripcion: descripcion.trim(),
      accesorios,
      fotografias
    };
  }

  // Agregar un accesorio al formulario
  function agregarAccesorio() {

    const valor = accesorio.trim();

    if (!valor) {
      setErrores((anteriores) => ({
        ...anteriores,
        accesorio: 'Escribe el nombre del accesorio.'
      }));
      return;
    }

    const repetidos = accesorios.filter((actual) => {
      return normalizarTexto(actual) === normalizarTexto(valor);
    });

    if (repetidos.length > 0) {

      setErrores((anteriores) => ({
        ...anteriores,
        accesorio: 'Este accesorio ya fue agregado.'
      }));

      return;
    }

    setAccesorios((anteriores) => [...anteriores, valor]);
    setAccesorio('');

    setErrores((anteriores) => ({
      ...anteriores,
      accesorio: ''
    }));

    setMensaje('Accesorio agregado. Guarda el equipo para conservarlo.');
  }

  // El borrador es temporal, no un registro del inventario
  function guardarBorrador() {

    try {

      localStorage.setItem(
        claveBorrador,
        JSON.stringify({
          ...obtenerDatos(),
          accesorio,
          fotografias
        })
      );

      setMensaje('Borrador guardado en este navegador.');

    } catch {

      setMensaje('No se pudo guardar el borrador.');
    }
  }

  function cargarBorrador() {

    try {

      const borrador = JSON.parse(
        localStorage.getItem(claveBorrador)
      );

      if (!borrador || typeof borrador.nombre !== 'string') {

        setMensaje('No hay un borrador guardado para este formulario.');

        return;
      }

      cargarDatos(borrador);

      setMensaje('Borrador recuperado. Revisa los datos antes de guardar.');

    } catch {

      setMensaje('No se pudo recuperar el borrador.');
    }
  }

  // POST o PUT: guardar los datos realmente en PostgreSQL
  async function guardar(evento) {

    evento.preventDefault();

    if (guardando) {
      return;
    }

    const datos = obtenerDatos();

    // Reutilizar las validaciones de nuestra P1
    const encontrados = validarEquipo(datos, equipos, id);

    // Encontrar el ID real de la categoría seleccionada
    const categoriaSeleccionada = categoriasBD.find((actual) => {
      return actual.nombre === categoria;
    });

    if (!categoriaSeleccionada) {
      encontrados.categoria = 'Selecciona una categoría válida.';
    }

    if (accesorio.trim()) {
      encontrados.accesorio = 'Pulsa Agregar para incluir este accesorio.';
    }

    setErrores(encontrados);

    if (Object.keys(encontrados).length > 0) {

      setMensaje('Revisa los campos marcados antes de guardar.');

      return;
    }

    // Conservar las condiciones anteriores si estamos editando
    const datosEquipo = {
      ...equipoActual,
      ...datos,
      categoriaId: categoriaSeleccionada.id
    };

    setGuardando(true);

    try {

      let equipoGuardado;

      if (editando) {

        // PUT /api/equipos/:id
        equipoGuardado = await actualizarEquipo(
          Number(id),
          datosEquipo
        );

      } else {

        // POST /api/equipos
        equipoGuardado = await registrarEquipo(datosEquipo);
      }

      // El equipo ya está guardado en PostgreSQL
      try {
        localStorage.removeItem(claveBorrador);
      } catch {
        // Un error del borrador no afecta la base de datos
      }

      // PostgreSQL genera el ID, ya no lo calculamos en React
      navigate(`/encargado/equipo/${equipoGuardado.id}`, {

        state: {
          mensaje: editando
            ? 'Equipo actualizado correctamente.'
            : 'Equipo registrado. Ahora agrega sus unidades.'
        }
      });

    } catch (error) {

      const campos = error.errores || {};

      setErrores({
        ...campos,
        categoria: campos.categoriaId || campos.categoria
      });

      setMensaje(error.message);

    } finally {

      setGuardando(false);
    }
  }

  // Esperar a que termine el GET del inventario
  if (cargando) {
    return (
      <PanelEncargado>
        <p>Cargando datos del equipo...</p>
      </PanelEncargado>
    );
  }

  // Mostrar un error cuando no se pudo cargar el inventario
  if (errorPersistencia && equipos.length === 0) {
    return (
      <PanelEncargado>
        <p role="alert">{errorPersistencia}</p>
        <Link to="/encargado/inventario">Volver al inventario</Link>
      </PanelEncargado>
    );
  }

  // Si el ID no corresponde a un equipo existente
  if (editando && !equipoActual) {
    return (
      <PanelEncargado>
        <h1 className="text-2xl mb-4">Equipo no encontrado</h1>
        <Link to="/encargado/inventario">Volver al inventario</Link>
      </PanelEncargado>
    );
  }

  return (
    <PanelEncargado>

      <p className="text-sm text-gris">Inventario / {titulo}</p>
      <h1 className="text-3xl font-semibold mb-6">{titulo}</h1>

      {mensaje && (
        <p role="status" className="bg-primario-suave p-3 rounded mb-4">
          {mensaje}
        </p>
      )}

      <form onSubmit={guardar} noValidate>

        <div className="grid lg:grid-cols-3 gap-6">

          <div className="lg:col-span-2 bg-white border border-borde rounded p-6 space-y-4">

            <h2 className="font-semibold text-primario border-b border-borde pb-2">
              Identificación
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">

              <CampoInventario id="nombre" etiqueta="Nombre del equipo" error={errores.nombre}>
                <input
                  id="nombre"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  aria-invalid={Boolean(errores.nombre)}
                  aria-describedby={errores.nombre && 'nombre-error'}
                  className={campoClase}
                />
              </CampoInventario>

              <CampoInventario id="categoria" etiqueta="Categoría" error={errores.categoria}>
                <select
                  id="categoria"
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  aria-invalid={Boolean(errores.categoria)}
                  aria-describedby={errores.categoria && 'categoria-error'}
                  className={campoClase}
                >
                  <option value="">Seleccionar categoría</option>

                  {categorias.map((opcion) => (
                    <option key={opcion}>{opcion}</option>
                  ))}
                </select>
              </CampoInventario>

              <CampoInventario id="marca" etiqueta="Marca" error={errores.marca}>
                <input
                  id="marca"
                  value={marca}
                  onChange={(e) => setMarca(e.target.value)}
                  aria-invalid={Boolean(errores.marca)}
                  aria-describedby={errores.marca && 'marca-error'}
                  className={campoClase}
                />
              </CampoInventario>

              <CampoInventario id="modelo" etiqueta="Modelo" error={errores.modelo}>
                <input
                  id="modelo"
                  value={modelo}
                  onChange={(e) => setModelo(e.target.value)}
                  aria-invalid={Boolean(errores.modelo)}
                  aria-describedby={errores.modelo && 'modelo-error'}
                  className={campoClase}
                />
              </CampoInventario>

            </div>

            <CampoInventario id="descripcion" etiqueta="Descripción pública" error={errores.descripcion}>
              <textarea
                id="descripcion"
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                rows={4}
                aria-invalid={Boolean(errores.descripcion)}
                aria-describedby={errores.descripcion && 'descripcion-error'}
                className={campoClase}
              />
            </CampoInventario>

            <p className="text-xs text-gris">
              {descripcion.length}/400 caracteres
            </p>

            <h2 className="font-semibold">Accesorios incluidos</h2>

            {accesorios.length === 0 && (
              <p className="text-sm text-gris">
                Sin accesorios registrados.
              </p>
            )}

            {accesorios.map((actual) => (

              <div
                key={actual}
                className="flex justify-between gap-3 border border-borde rounded px-3 py-2"
              >
                {actual}

                <button
                  type="button"
                  onClick={() => {
                    setAccesorios((anteriores) => {
                      return anteriores.filter((a) => a !== actual);
                    });
                  }}
                  className="text-peligro"
                >
                  Quitar
                </button>
              </div>
            ))}

            <CampoInventario id="accesorio" etiqueta="Nuevo accesorio" error={errores.accesorio}>

              <div className="flex gap-2">

                <input
                  id="accesorio"
                  value={accesorio}
                  onChange={(e) => setAccesorio(e.target.value)}
                  aria-invalid={Boolean(errores.accesorio)}
                  aria-describedby={errores.accesorio && 'accesorio-error'}
                  className={`${campoClase} min-w-0`}
                />

                <button
                  type="button"
                  onClick={agregarAccesorio}
                  className="border border-primario text-primario px-4 rounded"
                >
                  Agregar
                </button>

              </div>
            </CampoInventario>

          </div>

          <div className="bg-white border border-borde rounded p-6 space-y-4">

            <h2 className="font-semibold">Fotografías</h2>

            <SelectorFotos
              onAgregar={(imagen) => {
                setFotosArchivo((actuales) => [...actuales, imagen]);
              }}
              onError={(texto) => {
                setErrores((anteriores) => ({
                  ...anteriores,
                  fotografias: texto
                }));
              }}
            />

            <CampoInventario id="fotografias" etiqueta="Fotografías por enlace" error={errores.fotografias}>

              <textarea
                id="fotografias"
                value={fotosTexto}
                onChange={(e) => setFotosTexto(e.target.value)}
                rows={4}
                placeholder="https://ejemplo.com/equipo.jpg"
                aria-invalid={Boolean(errores.fotografias)}
                aria-describedby={errores.fotografias && 'fotografias-error'}
                className={campoClase}
              />

            </CampoInventario>

            <p className="text-xs text-gris">
              Opcional: una dirección de imagen por línea.
              Hasta tres fotografías en total.
            </p>

            {fotosArchivo.length > 0 && (
              <button
                type="button"
                onClick={() => setFotosArchivo([])}
                className="text-peligro underline"
              >
                Quitar fotografías seleccionadas
              </button>
            )}

            {fotografias.length === 0 && (
              <p className="text-sm text-gris">
                Sin fotografías registradas.
              </p>
            )}

            {fotografias.map((url, indice) => (

              <div
                key={`${indice}-${url}`}
                className="aspect-square bg-gray-100 rounded overflow-hidden grid place-items-center"
              >
                <FotoEquipo
                  url={url}
                  nombre={`${nombre || 'Equipo'} · foto ${indice + 1}`}
                />
              </div>
            ))}

          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-3 mt-6">

          <Link
            to="/encargado/inventario"
            className="px-4 py-2 text-primario underline"
          >
            Cancelar
          </Link>

          <button
            type="button"
            onClick={cargarBorrador}
            className="border border-borde px-4 py-2 rounded"
          >
            Cargar borrador
          </button>

          <button
            type="button"
            onClick={guardarBorrador}
            className="border border-primario text-primario px-4 py-2 rounded"
          >
            Guardar borrador
          </button>

          <button
            type="submit"
            disabled={guardando}
            className="bg-primario text-white px-4 py-2 rounded disabled:opacity-40"
          >
            {guardando ? 'Guardando...' : textoBoton}
          </button>

        </div>

      </form>

    </PanelEncargado>
  );
}
