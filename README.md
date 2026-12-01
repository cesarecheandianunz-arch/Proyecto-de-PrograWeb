# Almacén de Equipos · Tema 7 (avance)

Programación Web · Universidad de Lima · 2026-2. Interfaz en React + Tailwind (frontend).

El backend (Express + Prisma + PostgreSQL) está en otro repositorio: [ProyectoPrograWeb-Backend](https://github.com/cesarecheandianunz-arch/ProyectoPrograWeb-Backend). Con la API corriendo en el puerto 3000, `npm run dev` reenvía `/api` a ella (proxy en `vite.config.js`).

Verificado con Node.js 24.21.

## Cómo correrlo

```bash
npm install
npm run dev
```

Abre la URL que aparece en la terminal (normalmente http://localhost:5173).

## Demostración del frontend

En Inicio están los enlaces «Vista del estudiante» y «Vista del encargado».
Permiten revisar HU-1 a HU-5 sin cambiar direcciones manualmente.

## Conexión con el backend (HU-1 ya conectada)

Registro, registro de encargado, inicio de sesión, recuperación de contraseña y
Mi cuenta usan la API real del repositorio
[ProyectoPrograWeb-Backend](https://github.com/cesarecheandianunz-arch/ProyectoPrograWeb-Backend).
Levanta primero la API (`npm run dev` en ese repo, puerto 3000) y luego este front:
`vite.config.js` reenvía `/api` al puerto 3000.

Para llamar a la API desde cualquier HU usa `apiFetch` de `src/utils/api.js`
(no `fetch` directo): agrega la URL de la API y el token de la sesión.

```js
import { apiFetch } from '../../utils/api';
const datos = await apiFetch('/encargado/historial');
await apiFetch('/encargado/pagos', { method: 'POST', body: { estudianteId, monto } });
```

- Errores: `catch (err)` → `err.message` (general), `err.errores` (por campo), `err.status`.
- Usuario de la sesión: `const { usuario } = useCuenta();` (`usuario.rol`, `usuario.id`, …).
- En GitHub Pages: variable `VITE_API_URL` = `https://TU-API.onrender.com/api` (sin barra final).

Solicitudes, aprobaciones, entregas, devoluciones, renovaciones y pagos comparten
los mismos datos y se conservan en el navegador. La entrega requiere una solicitud
aprobada y una fecha dentro del rango solicitado que no sea futura.

```bash
npm test
npm run build
```

Las pruebas cubren las reglas de HU-2 y el recorrido integrado de préstamos.
La explicación por historia, los complementos y la demostración están en
[Integracion-frontend-paso-a-paso.md](docs/Integracion-frontend-paso-a-paso.md).

Para las imágenes de entrega, copia los nueve archivos indicados en [public/img/README.md](public/img/README.md). Las rutas ya están configuradas.

También se admiten rutas locales `/img/`, enlaces HTTP/HTTPS o selección de JPG/PNG, hasta tres
fotografías por equipo y 600 KB por archivo. No se necesitan servicios externos.

## Dónde está cada historia

| Historia | Carpeta |
|---|---|
| HU-1 Cuenta y acceso | `src/pages/hu1` |
| HU-2 Inventario | `src/pages/hu2` |
| HU-3 Catálogo y solicitud | `src/pages/hu3` |
| HU-4 Aprobación y entrega | `src/pages/hu4` |
| HU-5 Devoluciones | `src/pages/hu5` |

- Datos de prueba: `src/datos.js`
- Componentes comunes (navbar, footer, panel del encargado, etiquetas, tarjeta de equipo): `src/components`
- Rutas: `src/App.jsx`
- Colores del sistema de diseño: `src/index.css`

## Cómo trabajar en grupo

Cada integrante trabaja en su propia rama y luego abre un pull request:

```bash
git checkout -b hu3-catalogo
git add .
git commit -m "Avance del catálogo"
git push -u origin hu3-catalogo
```
