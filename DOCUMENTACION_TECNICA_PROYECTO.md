# Documentación técnica del proyecto Food Truck

Base técnica para redactar el informe académico del proyecto integrador. Todo lo que figura aquí surge del código del repositorio, de los comandos ejecutados o de pruebas informadas. Lo que no pudo comprobarse se marca como **Pendiente de verificación**.

- Repositorio: https://github.com/EmiMoreno17/Pedidos-Foodtruck
- Versión documentada: rama `master`, commit `99452e0`.
- Fecha de la revisión: 06/12/2026.

---

## 1. Descripción general del sistema

Aplicación web full-stack (stack MERN) para gestionar los pedidos de un Food Truck. Tiene dos partes que se despliegan por separado:

- **Backend** (`backend/`): API REST con Node.js y Express que guarda los datos en MongoDB Atlas mediante Mongoose.
- **Frontend** (`frontend/`): aplicación de una sola página hecha con React y Vite, que consume la API.

El sistema maneja dos entidades: el **catálogo de productos** (`Producto`) y los **pedidos** (`Pedido`).

## 2. Objetivo del proyecto y problema que busca resolver

Según el README, la aplicación permite registrar y seguir los pedidos de un Food Truck, y está pensada para tres roles: el cajero (carga pedidos), el cocinero (avanza los estados) y el encargado (controla los pedidos).

El sistema resuelve:

- Que los precios salgan de una única fuente (el catálogo) y que el total lo calcule el servidor, sin depender de lo que envía el cliente.
- Que cada pedido conserve el precio aplicado en la compra, aunque el catálogo cambie después.
- Que los pedidos avancen por sus estados en un orden fijo, sin saltear ni retroceder, incluso si se hacen dos clics a la vez.
- Que la cocina vea los pedidos pendientes del más antiguo al más nuevo, para prepararlos en orden.

## 3. Alcance y funcionalidades implementadas

Implementado:

- Registrar productos (nombre y precio), listar el catálogo en orden alfabético y modificar el precio.
- Crear pedidos eligiendo productos del catálogo y cantidades; el servidor copia el nombre y el precio y calcula el total.
- Listar todos los pedidos (del más nuevo al más antiguo).
- Listar los pedidos pendientes, es decir, no entregados (del más antiguo al más nuevo).
- Avanzar el estado de un pedido: `recibido → en_preparacion → listo → entregado`.
- Health check de la API (`GET /api/health`), que también informa si hay conexión con MongoDB.
- Interfaz web con cuatro secciones: Productos, Nuevo pedido, Pedidos pendientes y Todos los pedidos.

Fuera del alcance (no implementado, no fue solicitado):

- Eliminar o desactivar productos (CLAUDE.md §5: "No se eliminan ni desactivan productos").
- Eliminar o editar pedidos.
- Autenticación y autorización de usuarios.

## 4. Tecnologías y herramientas utilizadas

Versiones instaladas, según `node_modules` y los `package-lock.json`:

| Parte | Tecnología | Versión |
|---|---|---|
| Entorno de ejecución | Node.js | 24.x (`engines` del backend: `"24.x"`); desarrollo verificado con 24.18.0 |
| Backend | Express | 5.3.0 |
| Backend | Mongoose | 9.13.2 (driver `mongodb` 7.9.1) |
| Backend | cors | 2.8.6 |
| Frontend | React y React DOM | 19.3.1 |
| Frontend | Vite | 8.4.1 (con `@vitejs/plugin-react` 6.3.1) |
| Calidad | ESLint (frontend) | 10.16.0 |
| Tests del backend | Jest, supertest, mongodb-memory-server | 30.5.2, 7.3.2, 11.4.0 |
| Tests del frontend | Vitest, jsdom, Testing Library (react, user-event, jest-dom) | 5.1.2, 31.0.1, 16.3.3 / 14.6.14 / 8.0.0 |
| Base de datos | MongoDB Atlas | Cluster en la nube (versión del servidor: Pendiente de verificación) |
| Despliegue | Vercel | Dos proyectos (backend y frontend) |
| Control de versiones | Git y GitHub | Repositorio público |
| Gestión | Trello | Tablero "Food Truck Tablero" |

No se usan librerías de validación: las validaciones están escritas a mano (CLAUDE.md §7).

## 5. Arquitectura general del sistema

```
Navegador ── React (frontend/) ──HTTP/JSON──> API Express (backend/) ──Mongoose──> MongoDB Atlas
```

- El frontend nunca accede a la base de datos: todo pasa por la API.
- La API devuelve siempre JSON con el formato `{ "data": ... }` (éxito) o `{ "error": { "mensaje", "detalles" } }` (error).
- El backend está organizado en capas (rutas, controladores, servicios, modelos y configuración).
- El frontend centraliza las solicitudes HTTP en una capa de servicios.

| Entorno | Frontend | Backend | Base de datos |
|---|---|---|---|
| Desarrollo | `npm run dev` en http://localhost:5173 | `npm run dev` (entrada `src/server.js`) en http://localhost:3000 | Base `foodtruck` en MongoDB Atlas |
| Producción | Proyecto de Vercel con *Root Directory* `frontend` | Proyecto de Vercel con *Root Directory* `backend` (entrada `index.js`), https://pedidos-foodtruck.vercel.app | Base `foodtruck_produccion`, en el mismo cluster de Atlas |
| Tests | Vitest con la API simulada | Jest + supertest, en memoria | Instancia temporal de MongoDB (`mongodb-memory-server`), base `foodtruck_test` |

## 6. Estructura y organización del backend

```
backend/
├── index.js                 entrada en Vercel (producción)
├── jest.config.js           configuración de Jest
├── tests/                   tests de integración y setup (tests/setup/)
└── src/
    ├── app.js               arma Express: CORS, JSON, rutas, 404 y errores (sin conectarse a la base)
    ├── server.js            entrada de desarrollo: conecta y hace app.listen()
    ├── config/env.js        cargarConfig(): lee y valida PORT, MONGODB_URI y CORS_ORIGIN
    ├── config/db.js         conectarDB(uri) y hayConexionDB()
    ├── routes/              healthRoutes.js, productoRoutes.js, pedidoRoutes.js
    ├── controllers/         healthController.js, productoController.js, pedidoController.js
    ├── services/            productoService.js, pedidoService.js (reglas de negocio y validaciones)
    ├── models/              Producto.js, Pedido.js (esquemas de Mongoose)
    ├── middlewares/         notFound.js (404), errorHandler.js (manejo central de errores)
    └── utils/               HttpError.js, validaciones.js
```

Responsabilidades de cada capa:

- **Rutas:** asocian el método y la ruta con el controlador. En `pedidoRoutes.js`, `/pendientes` se declara antes que `/:id/estado`.
- **Controladores:** reciben la solicitud, llaman al servicio y responden con el código HTTP. No contienen lógica de negocio; Express 5 envía al manejador de errores cualquier error de una función `async`.
- **Servicios:** validan los datos, aplican las reglas de negocio y lanzan `HttpError(status, mensaje, detalles)` ante datos inválidos o transiciones no permitidas.
- **Modelos:** definen los esquemas, con validadores que funcionan como segunda barrera.
- **Middlewares:** `notFound` responde 404 a rutas inexistentes y `errorHandler` traduce todos los errores al formato común.

**Puntos de entrada:**

- `src/server.js` (desarrollo): `cargarConfig()` → `conectarDB()` → `app.listen(port)`. Si algo falla, informa el motivo y termina el proceso.
- `index.js` (producción en Vercel): `import 'express'` → `cargarConfig()` → `await conectarDB(mongodbUri)` (await de nivel superior) → `export default app`. La app se exporta recién con la conexión y los índices listos.
- `src/app.js` no se conecta a la base, para poder probarlo en los tests sin levantar el servidor.

## 7. Estructura y organización del frontend

```
frontend/src/
├── main.jsx                 monta <App /> en el DOM
├── App.jsx                  página única con las cuatro secciones
├── services/                api.js (único lugar con fetch), productosService.js, pedidosService.js
├── hooks/useConsulta.js     consulta a la API con estados { datos, cargando, error, recargar }
├── components/              FormularioProducto, ListaProductos, FilaProducto, FormularioPedido, FilaItem,
│                            ListaPedidos, TarjetaPedido, Mensaje, CampoFormulario, CampoSeleccion
├── utils/                   estados.js, formato.js, validaciones.js, validarProducto.js, validarPedido.js
└── test/setup.js            configuración de los tests (jest-dom y limpieza entre tests)
```

- **`App.jsx`:**
  - consulta el catálogo una sola vez y lo comparte entre "Productos" y "Nuevo pedido";
  - recarga juntas las listas "Pedidos pendientes" y "Todos los pedidos" (al registrar un pedido, al avanzar un estado o con el botón "Actualizar").
- **`services/api.js`:**
  - arma la URL con `VITE_API_URL`;
  - convierte los errores del backend en `ApiError` con su mensaje, código y detalles;
  - informa claramente cuando no hay conexión o cuando falta configurar `VITE_API_URL`.
- **`hooks/useConsulta.js`:** maneja los estados de carga, error y recarga, y descarta las respuestas viejas que llegan tarde.
- **`utils/estados.js`:** define el orden de los estados y su texto legible (`en_preparacion` → "En preparación"). La conversión existe solo en el frontend.
- **`utils/formato.js`:** muestra precios en pesos argentinos sin decimales y fechas en formato corto de 24 horas (`es-AR`).
- **`utils/validar*.js`:** repiten en el navegador las reglas del backend, para mostrar los errores junto a cada campo antes de enviar. El backend vuelve a validar todo.
- **Estados de pantalla:** las listas y formularios contemplan carga, vacío y error. Los botones se desactivan mientras se envía una solicitud, lo que evita los envíos dobles.

## 8. Modelo de datos y relaciones entre entidades

**`Producto`** (`backend/src/models/Producto.js`, colección `productos`):

| Campo | Tipo | Reglas |
|---|---|---|
| `nombre` | String | Obligatorio, `trim`, máximo 50 caracteres. Índice único con *collation* `{ locale: 'es', strength: 1 }`: no distingue mayúsculas ni acentos |
| `precio` | Number | Obligatorio, entero mayor a cero |
| `createdAt`, `updatedAt` | Date | `timestamps` de Mongoose |

**`Pedido`** (`backend/src/models/Pedido.js`, colección `pedidos`):

| Campo | Tipo | Reglas |
|---|---|---|
| `cliente` | String | Obligatorio, `trim`, máximo 50 caracteres |
| `items` | Array de subdocumentos (sin `_id` propio) | Al menos un ítem |
| `items[].producto` | ObjectId, `ref: 'Producto'` | Opcional: los pedidos anteriores al catálogo no lo tienen |
| `items[].nombre` | String | Obligatorio, máximo 50 caracteres (copiado del catálogo) |
| `items[].cantidad` | Number | Obligatorio, entero mayor a cero |
| `items[].precioUnitario` | Number | Obligatorio, entero mayor a cero (copiado del catálogo) |
| `total` | Number | Obligatorio, entero mayor a cero (calculado por el servidor) |
| `estado` | String | `enum`: `recibido`, `en_preparacion`, `listo`, `entregado`. Por defecto `recibido` |
| `createdAt`, `updatedAt` | Date | `timestamps`. `createdAt` es la fecha del pedido |

**Relación:** cada ítem de un `Pedido` guarda el id del `Producto` (`items[].producto`), junto con una **copia** de su nombre y precio en el momento de la compra. Es la única relación entre entidades. El código no usa `populate`: el pedido se muestra con los datos copiados, sin consultar el catálogo.

## 9. Descripción de los endpoints y reglas de negocio

Todas las rutas comienzan con `/api`.

| Método y ruta | Servicio | Respuestas |
|---|---|---|
| `GET /api/health` | `healthController.obtenerEstado` | 200 `{ data: { estado: 'ok' } }` · 503 sin conexión con la base |
| `POST /api/productos` | `productoService.crearProducto` | 201 · 400 datos inválidos · 409 nombre repetido |
| `GET /api/productos` | `productoService.listarProductos` | 200 (orden alfabético con la misma *collation*) |
| `PATCH /api/productos/:id` | `productoService.actualizarPrecio` | 200 · 400 id o precio inválido · 404 no existe |
| `POST /api/pedidos` | `pedidoService.crearPedido` | 201 · 400 datos inválidos o producto inexistente |
| `GET /api/pedidos` | `pedidoService.listarPedidos` | 200 (`createdAt` descendente, desempate por `_id`) |
| `GET /api/pedidos/pendientes` | `pedidoService.listarPendientes` | 200 (estado distinto de `entregado`, `createdAt` ascendente) |
| `PATCH /api/pedidos/:id/estado` | `pedidoService.avanzarEstado` | 200 · 400 id o estado inválido · 404 no existe · 409 transición inválida o estado modificado por otra solicitud |

Cualquier ruta inexistente responde 404 y cualquier error no previsto, 500.

**Reglas al crear un pedido** (`crearPedido`):

1. `validarDatosPedido` comprueba la forma de los datos sin consultar la base y devuelve todos los errores juntos:
   - `cliente` es un texto obligatorio de hasta 50 caracteres;
   - `items` es una lista no vacía;
   - cada ítem tiene `productoId` (24 caracteres hexadecimales) y `cantidad` (entero mayor a cero).
2. `armarItemsDesdeCatalogo` busca todos los productos en **una sola consulta** (`Producto.find({ _id: { $in: ids } })`). Si alguno no existe, responde 400 indicando el ítem (`items[i].productoId`).
3. Copia `nombre` y `precio` del catálogo en cada ítem y calcula el `total` con `calcularTotal` (suma de `cantidad × precioUnitario`). Si el total supera el máximo entero seguro, responde 400.
4. Guarda el pedido. El estado inicial (`recibido`) y la fecha (`createdAt`) los asigna el servidor. **Se ignoran** el nombre, el precio, el total y el estado que envíe el cliente.

**Reglas del catálogo** (`productoService`):

- Un nombre repetido, sin distinguir mayúsculas ni acentos, responde 409. Lo garantiza el índice único de la base (error 11000), incluso ante dos altas simultáneas.
- `actualizarPrecio` modifica solo el precio e ignora cualquier otro dato.
- Los pedidos ya registrados no cambian, porque guardan su propia copia del precio.

## 10. Validaciones y manejo de errores

- **Doble validación en el backend:**
  - los servicios validan a mano con `utils/validaciones.js` (`esObjeto`, `esEnteroPositivo`, `esIdValido`, `validarTexto`, `LARGO_MAXIMO_TEXTO = 50`);
  - los esquemas de Mongoose validan de nuevo antes de guardar.
- **Enteros estrictos:** `esEnteroPositivo` usa `Number.isSafeInteger`, así que no acepta decimales, números escritos como texto (`"2"`) ni valores fuera de rango.
- **`errorHandler`** (`middlewares/errorHandler.js`):

  | Error | Respuesta |
  |---|---|
  | `HttpError` | Su código y mensaje, con `detalles` |
  | `ValidationError` de Mongoose | 400 con la lista de campos |
  | JSON mal formado | 400 |
  | Otros errores de la solicitud (4xx) | 400 genérico |
  | Error no previsto | 500 `"Error interno del servidor."`; el detalle solo se registra en la consola del servidor |

- **Formato de `detalles`:**
  - 400: lista de `{ campo, mensaje }`;
  - 409 por transición de estado: `{ estadoActual, estadoSolicitado, estadoSiguiente }`;
  - 409 por nombre repetido: lista con el campo `nombre`.
- **Frontend:**
  - valida antes de enviar;
  - muestra los errores del backend junto a cada campo, usando `detalles`;
  - informa los errores de conexión con un mensaje claro y un botón "Reintentar".

## 11. Integración entre frontend, backend y MongoDB Atlas

- El frontend llama a la API en `VITE_API_URL`:
  - en desarrollo, `http://localhost:3000/api`;
  - en producción, la URL del backend en Vercel.

  Vite incluye el valor en el código **al compilar**, así que cambiarlo exige un nuevo deploy.
- El backend autoriza por CORS **un único origen**, el de `CORS_ORIGIN`. Se verificó que la API de producción devuelve `Access-Control-Allow-Origin` con la URL del frontend configurada.
- El backend se conecta a Atlas con la cadena de `MONGODB_URI`. El nombre de la base sale de esa cadena (la parte que va antes del `?`): `foodtruck` en desarrollo y `foodtruck_produccion` en producción. El código no fija el nombre de la base.

| Variable | Dónde | Uso |
|---|---|---|
| `PORT` | `backend/.env` (solo desarrollo) | Puerto local, por defecto 3000 |
| `MONGODB_URI` | `backend/.env` y Vercel (backend) | Cadena de conexión de Atlas (sensible) |
| `CORS_ORIGIN` | `backend/.env` y Vercel (backend) | Origen autorizado del frontend |
| `MONGOMS_DISABLE_POSTINSTALL` | Vercel (backend) | `1`: evita descargar MongoDB para tests durante la instalación |
| `VITE_API_URL` | `frontend/.env` y Vercel (frontend) | URL base de la API (no es secreta) |

## 12. Gestión de estados de los pedidos

- La secuencia se define en `ESTADOS` (`backend/src/models/Pedido.js`): `['recibido', 'en_preparacion', 'listo', 'entregado']`.
- **El frontend envía el estado destino** (`{ estado }`), y `avanzarEstado` verifica que sea **exactamente el siguiente**:

  | Caso | Respuesta |
  |---|---|
  | Pedir el mismo estado, saltear o retroceder | 409, con un mensaje distinto para cada caso |
  | Pedido ya entregado | 409 (`estadoSiguiente: null`) |
  | Estado inexistente o faltante | 400 |

- **Solicitudes simultáneas:** la actualización usa `findOneAndUpdate({ _id: id, estado: estadoActual }, ...)`, que solo cambia el pedido si su estado sigue siendo el que se leyó. Si otra solicitud lo cambió antes, responde 409 en lugar de saltear un estado.
- **Pendientes:** `listarPendientes` devuelve los pedidos con estado distinto de `entregado`. Un pedido entregado deja de verse en "Pedidos pendientes" y sigue en "Todos los pedidos".
- **Frontend:**
  - el botón muestra el paso siguiente ("Pasar a «Listo»");
  - en "Pedidos pendientes", el botón no aparece en los pedidos entregados;
  - en "Todos los pedidos" no hay botones;
  - mientras se envía, el botón se desactiva.

## 13. Estrategia de pruebas y resultados

### Tests automatizados (ejecutados el 06/12/2026, Node.js 24.18.0)

**Backend** (`cd backend && npm test`): Jest + supertest contra una instancia temporal de MongoDB (`mongodb-memory-server`, base `foodtruck_test` en `127.0.0.1`).

- No usa `.env` ni Atlas: `tests/setup/aislamiento.js` rechaza cualquier dirección que no sea local o que no use esa base.
- Los datos se borran antes de cada test.

Resultado: **106 de 106 tests pasan** (10 archivos).

| Archivo | Tests | Contenido |
|---|---|---|
| `productos.test.js` | 33 | Alta, validaciones, nombres repetidos (409), altas simultáneas, orden alfabético y cambio de precio |
| `pedidos.crear.test.js` | 30 | Precios del catálogo, datos falsos ignorados, productos inexistentes, validaciones, precio conservado ante un cambio del catálogo |
| `aislamiento.test.js` | 13 | Que los tests no puedan conectarse a Atlas ni a otra base |
| `pedidos.estado.test.js` | 12 | Secuencia de estados, transiciones inválidas (409), datos inválidos (400), inexistente (404) y solicitudes simultáneas |
| `pedidos.listar.test.js` | 6 | Orden de los listados y pendientes sin entregados |
| `entradaVercel.test.js` | 4 | `index.js` exporta la app con la conexión abierta |
| `health.test.js` | 3 | Health check, CORS y rutas inexistentes |
| `health.conexion.test.js` | 2 | Health check: 200 con conexión y 503 sin conexión |
| `entradaVercel.deteccion.test.js` | 2 | Regla de Vercel para elegir la entrada: elige `index.js` |
| `entradaVercel.configuracion.test.js` | 1 | `index.js` sin `MONGODB_URI` falla con un mensaje claro |

**Frontend** (`cd frontend && npm test`): Vitest + React Testing Library en jsdom, con la API simulada.

Resultado: **123 de 123 tests pasan** (13 archivos).

| Archivo | Tests |
|---|---|
| `utils/validaciones.test.js` | 22 |
| `utils/validarProducto.test.js` | 14 |
| `components/ListaPedidos.test.jsx` | 14 |
| `utils/validarPedido.test.js` | 12 |
| `components/ListaProductos.test.jsx` | 12 |
| `utils/estados.test.js` | 10 |
| `components/FormularioPedido.test.jsx` | 10 |
| `services/api.test.js` | 7 |
| `services/servicios.test.js` | 7 |
| `hooks/useConsulta.test.jsx` | 5 |
| `components/FormularioProducto.test.jsx` | 5 |
| `App.test.jsx` | 3 |
| `utils/formato.test.js` | 2 |

**Otras verificaciones:**

- `npm run lint` (frontend) sin errores.
- `npm run build` (frontend) correcto.
- `npm audit --omit=dev`: 0 vulnerabilidades en producción en los dos proyectos.
- En el backend, 5 avisos moderados en dependencias de desarrollo (glob y minimatch, usados por Jest), documentados en el README.
- **Instalación desde cero:** un clon limpio del repositorio de GitHub, instalado con `npm ci` y sin archivos `.env`, pasó los 106 y 123 tests, el linter y el build.

### Pruebas manuales

- **Durante el desarrollo:** antes de la etapa de tests, cada historia se verificó manualmente (solicitudes a la API y pruebas en pantalla), según CLAUDE.md §9.
- **En producción:** las informó el autor del proyecto. Abarcan:
  - comunicación entre frontend y backend, y CORS;
  - conexión con Atlas y datos guardados en `foodtruck_produccion`;
  - creación de pedidos y cálculo del total;
  - pendientes y avance de estados;
  - los entregados salen de pendientes y siguen en el listado general;
  - persistencia al recargar;
  - no se puede avanzar más allá de `entregado`.
- **Verificaciones anónimas propias** (06/12/2026):
  - `GET https://pedidos-foodtruck.vercel.app/api/health` → 200 `{"data":{"estado":"ok"}}`;
  - https://pedidos-foodtruck-frontend.vercel.app carga sin iniciar sesión y usa la API `https://pedidos-foodtruck.vercel.app/api`;
  - la API autoriza por CORS ese dominio (`Access-Control-Allow-Origin`), tanto en la consulta previa (`OPTIONS`) como en un `GET`.

## 14. Control de versiones y organización del trabajo

- **Repositorio:** https://github.com/EmiMoreno17/Pedidos-Foodtruck (público). Rama principal: `master`.
- **Un commit por historia de usuario**, con aprobación previa (CLAUDE.md §12).
- **Ramas** (todas integradas en `master` y publicadas en GitHub):

| Rama | Uso |
|---|---|
| `master` | Backend (HU-01 a HU-04) y versión final integrada |
| `frontend` | Base del frontend, CORS e historias HU-05 a HU-10 |
| `feature/backend-tests` | Tests del backend (desde `frontend`, mergeada en `frontend`) |
| `feature/frontend-tests` | Tests del frontend (desde `frontend`, mergeada en `frontend`) |
| `feature/deploy-vercel` | Adaptación al despliegue (desde `master`, integrada en `master`) |
| `fix/entrada-vercel` | Corrección de la entrada de Express en Vercel (desde `master`, integrada en `master`) |

**Historial de `master`, del más antiguo al más nuevo:**

| Commit | Contenido |
|---|---|
| `9d50175` | Base del Backend |
| `cc5a178` | HU-01 |
| `321a228` | HU-04 |
| `54e759e` | HU-02 |
| `9e41a9a` | HU-03 |
| `5254b2b` | Base del Frontend |
| `ecafe50` | README y configuración compartida de VS Code |
| `0ee8448` | HU-05 |
| `db556d7` | HU-07 |
| `45446dc` | HU-08 |
| `49d8127` | HU-09 |
| `582f7eb` | HU-10 |
| `6fdbb3f` | HU-06 |
| `19c5e46` | Tests del backend (+ merge `5907a9e`) |
| `b5141fb` | Tests del frontend (+ merge `1440385`) |
| `1c5e385` | Merge de `frontend` en `master` |
| `e76dcc6` | Despliegue en Vercel |
| `99452e0` | fix: corregir detección de entrada Express en Vercel |

- **Archivos excluidos de Git** (`.gitignore`): `node_modules/`, `.env` y `.env.*` (salvo `.env.example`), los ajustes personales de `.vscode/`, logs y archivos del sistema. Se revisó todo el historial: nunca se versionó un `.env` ni una credencial real.

## 15. Integración con Trello e historias de usuario

- Tablero: **"Food Truck Tablero"**, con las listas `backlog → Por hacer → En progreso → En revisión → Hecho`. Los criterios de aceptación de cada historia están en la descripción de su tarjeta.

| Historia | Título en Trello | Commit |
|---|---|---|
| HU-01 | Crear un pedido | `cc5a178` |
| HU-02 | Avanzar el estado de un pedido | `54e759e` |
| HU-03 | Consultar pedidos pendientes | `9e41a9a` |
| HU-04 | Listar todos los pedidos registrados | `321a228` |
| HU-05 | Registrar pedidos desde la interfaz web | `0ee8448` |
| HU-06 | Visualizar pedidos y sus estados | `6fdbb3f` |
| HU-07 | Registrar y administrar productos del catálogo | `db556d7` |
| HU-08 | Calcular los pedidos con los precios del catálogo | `45446dc` |
| HU-09 | Administrar el catálogo desde la interfaz web | `49d8127` |
| HU-10 | Crear pedidos eligiendo productos del catálogo | `582f7eb` |

- En la consulta al tablero del 04/12/2026, las diez tarjetas estaban en la lista "Hecho".
- El 06/12/2026 el autor revisó el tablero manualmente y confirmó que está correcto.
- Las etapas de tests y de despliegue no corresponden a historias de usuario (CLAUDE.md §9 y §12). Si tienen o no tarjetas en el tablero: Pendiente de verificación.

## 16. Despliegue y configuración del entorno de producción

**Dos proyectos de Vercel** creados desde el mismo repositorio:

| Proyecto | *Root Directory* | Qué se publica | URL |
|---|---|---|---|
| Backend | `backend` | API Express como función de Vercel (entrada `index.js`) | https://pedidos-foodtruck.vercel.app (health: `/api/health`) |
| Frontend | `frontend` | Sitio estático generado por Vite (`dist/`) | https://pedidos-foodtruck-frontend.vercel.app |

- **Node.js 24.x.**
  - Backend: lo fija `engines` en `package.json`. Vercel le da prioridad sobre la configuración del proyecto, que muestra 26.x pero indica que la anula el `package.json`.
  - Frontend: se elige en la configuración del proyecto (Pendiente de verificación).
- **Base de producción `foodtruck_produccion`.**
  - La usa un usuario de Atlas con el rol `readWrite` limitado a esa base.
  - *Network Access* permite `0.0.0.0/0`, porque Vercel no tiene IP fija.
  - Según lo definido en CLAUDE.md §10, los datos de desarrollo no se copian a producción y el catálogo inicial se carga desde la interfaz publicada.
- **Variables:** ver la sección 11. No se usa `vercel.json`.

**Problemas encontrados durante el despliegue y su solución:**

| Problema | Causa | Solución |
|---|---|---|
| La API respondía, pero `/api/health` daba 503 y las consultas fallaban a los 10 s (`buffering timed out`) | Vercel solo acepta como entrada de Express un archivo que importe `express` directamente. Como `index.js` no lo hacía, eligió `src/app.js`, que no abre la conexión | `import 'express';` en `index.js` y un test que reproduce la regla de detección (commit `99452e0`) |
| `Conectado a MongoDB Atlas (base de datos: test)` y luego `not allowed to do action [createCollection] on [test.pedidos]` | La `MONGODB_URI` cargada en Vercel no incluía el nombre de la base; el driver usa `test` por defecto. El usuario de producción, limitado a `foodtruck_produccion`, no pudo operar en `test` | Corregir la variable en Vercel agregando `/foodtruck_produccion` antes del `?` y volver a desplegar. Sin cambios de código |
| Advertencias de *install script* no aprobado (`@parcel/watcher`, `mongodb-memory-server`) | npm 11 bloquea los scripts de instalación no aprobados | Ninguna: son dependencias de desarrollo y no afectan a la API |

## 17. Seguridad y limitaciones conocidas

- **Sin autenticación ni autorización:** cualquiera que conozca la URL del backend puede usar la API. No fue un requisito del proyecto.
- **CORS** restringe los orígenes en el navegador, pero no reemplaza la autenticación: no frena solicitudes hechas con otras herramientas.
- **Atlas** acepta conexiones desde `0.0.0.0/0`. La protección queda en las credenciales y en el usuario de permisos mínimos (`readWrite` solo sobre `foodtruck_produccion`). El error de permisos sobre la base `test` (sección 16) confirmó en la práctica esa limitación de permisos.
- **Credenciales:** solo en `backend/.env` (local) y en las variables de Vercel. Nunca se versionaron.
- **Errores 500** sin detalles internos.
- **Entradas validadas** antes de consultar la base: los ids con un formato fijo y los estados contra una lista cerrada, lo que evita la inyección de operadores de MongoDB.
- **Avisos de `npm audit`:** 5 moderados, solo en dependencias de desarrollo del backend. 0 en producción.
- **Los pedidos y productos no se pueden eliminar desde la aplicación**: los datos de prueba en producción quedan registrados.

## 18. Decisiones técnicas relevantes y sus justificaciones

| Decisión | Justificación |
|---|---|
| Copiar nombre y precio del producto en cada ítem del pedido | Un cambio posterior en el catálogo no altera los pedidos ya registrados (precio aplicado en la compra) |
| El servidor calcula el total e ignora precios, nombres y totales del cliente | El catálogo es la única fuente de precios; evita totales manipulados |
| Precios y cantidades enteros (`Number.isSafeInteger`) | Sin redondeos ni errores de punto flotante |
| Validación manual en `services/` más los validadores de Mongoose | Mensajes claros por campo sin librerías extra, con el esquema como segunda barrera |
| Índice único con *collation* española de fuerza 1 | La base impide nombres repetidos sin distinguir mayúsculas ni acentos, incluso con dos altas simultáneas |
| Actualización condicionada al estado leído (`findOneAndUpdate`) | Dos clics simultáneos no pueden saltear un estado |
| El frontend envía el estado destino y el backend valida que sea el siguiente | La regla de la secuencia vive en el servidor; el frontend solo muestra el paso siguiente |
| Texto legible de los estados solo en el frontend | La base guarda valores internos estables (`en_preparacion`) |
| Separar `app.js` de `server.js` | Los tests usan la app sin levantar el servidor ni conectarse a Atlas |
| `index.js` como entrada de Vercel, con `await` de nivel superior | La conexión se abre una vez por instancia y ninguna solicitud se atiende antes de conectar |
| `import 'express'` en `index.js` | Requisito de Vercel para reconocer la entrada; protegido por un test |
| `/api/health` responde 503 sin conexión con la base | Un 200 engañoso ocultaba que la API no estaba conectada (así se detectó el problema de la entrada) |
| Base de producción separada (`foodtruck_produccion`) y usuario de permisos mínimos | Los datos de desarrollo no se mezclan con los de producción, y una credencial filtrada solo expone esa base |
| Tests de backend con `mongodb-memory-server` y controles de aislamiento | Los tests nunca pueden tocar Atlas |
| Capa de servicios en el frontend (`services/api.js`) | Las solicitudes HTTP están centralizadas, y los componentes no usan `fetch` |
| Una rama por etapa y un commit por historia, con aprobación previa | Historial ordenado y trazable con el tablero de Trello |
