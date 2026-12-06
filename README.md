# Food Truck — Gestión de pedidos

Aplicación web full-stack (MERN) para registrar y seguir los pedidos de un Food Truck.

## Descripción y objetivo

La aplicación permite:

- **Administrar un catálogo de productos** con su nombre y precio. El catálogo es la única fuente de los precios.
- **Registrar pedidos** con el nombre del cliente y los productos del catálogo con su cantidad. El servidor toma el nombre y el precio de cada producto del catálogo y calcula el total; el pedido guarda el precio aplicado en la compra, así que un cambio de precio posterior no lo altera.
- **Avanzar el estado** de cada pedido siguiendo un orden fijo: `recibido → en preparación → listo → entregado`, sin saltear ni retroceder estados.
- **Consultar los pedidos pendientes** (los no entregados), del más antiguo al más nuevo, para prepararlos en orden.
- **Listar todos los pedidos** con su estado y total, del más nuevo al más antiguo.

Está pensada para el cajero (carga pedidos), el cocinero (avanza los estados) y el encargado (controla los pedidos).

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Base de datos | MongoDB Atlas (en la nube) |
| Acceso a datos | Mongoose 9 |
| Backend | Node.js + Express 5 (API REST), `cors` para permitir el acceso del frontend |
| Frontend | React 19 + Vite 8 |
| Calidad de código | ESLint 10 (frontend) |

## Requisitos previos

- **Node.js 24.15 o superior dentro de la versión 24** (incluye npm), la misma versión que usa el despliegue en Vercel. Verificar con `node --version`.
- **Una cuenta de MongoDB Atlas** con:
  - un cluster creado;
  - un **usuario de base de datos** (*Security → Database Access*) con permiso de lectura y escritura. No es el mismo usuario con el que se inicia sesión en Atlas;
  - la **IP de la computadora habilitada** (*Security → Network Access*).
- Recomendado: **Visual Studio Code**. Al abrir el proyecto sugiere instalar la extensión de ESLint.

## Estructura del repositorio

```
├── backend/                  API REST
│   ├── .env.example          variables de entorno de ejemplo
│   ├── index.js              entrada de la API en Vercel (producción)
│   ├── jest.config.js        configuración de los tests
│   ├── tests/                tests de integración (Jest + supertest + MongoDB temporal)
│   └── src/
│       ├── config/           lectura de variables de entorno y conexión a MongoDB
│       ├── models/           esquemas de Mongoose del Pedido y del Producto
│       ├── services/         lógica de negocio y validaciones
│       ├── controllers/      reciben la solicitud y arman la respuesta
│       ├── routes/           definición de los endpoints
│       ├── middlewares/      ruta inexistente (404) y manejo central de errores
│       ├── utils/            error con código HTTP y validaciones compartidas
│       ├── app.js            configuración de Express
│       └── server.js         conexión a la base e inicio del servidor (desarrollo)
├── frontend/                 interfaz web
│   ├── .env.example          variables de entorno de ejemplo
│   └── src/
│       ├── services/         todas las llamadas HTTP a la API
│       ├── hooks/            carga de datos con estados de carga y error
│       ├── components/       componentes de React
│       ├── utils/            textos de los estados y formatos de precio y fecha
│       └── test/             configuración de los tests (los tests están junto a cada archivo)
└── CLAUDE.md                 reglas y decisiones del proyecto
```

## Variables de entorno

Cada carpeta tiene un archivo `.env.example`. Hay que copiarlo como `.env` y completarlo. Los archivos `.env` no se suben al repositorio.

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

En Windows (cmd): `copy backend\.env.example backend\.env` y `copy frontend\.env.example frontend\.env`.

| Archivo | Variable | Descripción | Ejemplo |
|---|---|---|---|
| `backend/.env` | `PORT` | Puerto del servidor | `3000` |
| `backend/.env` | `MONGODB_URI` | Cadena de conexión de MongoDB Atlas (*Connect → Drivers*). Debe incluir el nombre de la base antes del `?` | `mongodb+srv://usuario:password@cluster0.xxxxx.mongodb.net/foodtruck?retryWrites=true&w=majority` |
| `backend/.env` | `CORS_ORIGIN` | Dirección del frontend autorizada a usar la API | `http://localhost:5173` |
| `frontend/.env` | `VITE_API_URL` | URL base de la API | `http://localhost:3000/api` |

Si la contraseña de la base tiene caracteres especiales (`@`, `:`, `/`, `?`, `#`), hay que escribirlos codificados (por ejemplo, `@` → `%40`).

## Instalación y ejecución

Se necesitan **dos terminales**: una para el backend y otra para el frontend.

**1. Backend**

```bash
cd backend
npm install
npm run dev
```

Debe mostrar:

```
Conectado a MongoDB Atlas (base de datos: foodtruck)
Servidor escuchando en el puerto 3000
CORS habilitado para: http://localhost:5173
```

Para comprobarlo: abrir http://localhost:3000/api/health → `{"data":{"estado":"ok"}}`.

**2. Frontend**

```bash
cd frontend
npm install
npm run dev
```

Abrir http://localhost:5173 en el navegador.

### Comandos disponibles

| Carpeta | Comando | Uso |
|---|---|---|
| `backend/` | `npm run dev` | Inicia el servidor y lo reinicia al guardar cambios |
| `backend/` | `npm start` | Inicia el servidor |
| `backend/` | `npm test` | Ejecuta los tests del backend |
| `frontend/` | `npm run dev` | Inicia la aplicación en modo desarrollo |
| `frontend/` | `npm run build` | Genera la versión de producción en `frontend/dist/` |
| `frontend/` | `npm run preview` | Sirve localmente la versión de `dist/` |
| `frontend/` | `npm run lint` | Revisa el código con ESLint |
| `frontend/` | `npm test` | Ejecuta los tests del frontend |

## API

URL base: `http://localhost:3000/api`

| Método y ruta | Uso | Cuerpo | Respuestas |
|---|---|---|---|
| `GET /health` | Verificar que el servidor funciona y está conectado a MongoDB | — | 200 · 503 sin conexión con la base de datos |
| `POST /productos` | Registrar un producto en el catálogo | `{ nombre, precio }` | 201 creado · 400 datos inválidos · 409 nombre repetido |
| `GET /productos` | Listar el catálogo (orden alfabético) | — | 200 |
| `PATCH /productos/:id` | Modificar el precio de un producto | `{ precio }` | 200 · 400 id o precio inválido · 404 no existe |
| `POST /pedidos` | Crear un pedido | `{ cliente, items: [{ productoId, cantidad }] }` | 201 creado · 400 datos inválidos o producto inexistente |
| `GET /pedidos` | Listar todos los pedidos (del más nuevo al más antiguo) | — | 200 |
| `GET /pedidos/pendientes` | Listar los pedidos no entregados (del más antiguo al más nuevo) | — | 200 |
| `PATCH /pedidos/:id/estado` | Avanzar al estado siguiente | `{ estado: "<estado siguiente>" }` | 200 · 400 id o estado inválido · 404 no existe · 409 transición inválida o estado modificado por otra solicitud |

### Reglas del catálogo de productos

- `nombre`: obligatorio, hasta 50 caracteres. No puede repetirse, sin distinguir mayúsculas ni acentos ("Hamburguesa" y "hamburguésa" son el mismo nombre → 409).
- `precio`: número entero mayor a cero.
- `PATCH /productos/:id` solo modifica el precio; cualquier otro dato se ignora. Los pedidos ya registrados no cambian.
- Los productos no se eliminan.

### Reglas al crear un pedido

- `cliente`: obligatorio, hasta 50 caracteres.
- `items`: al menos uno. Cada ítem tiene `productoId` (id de un producto del catálogo) y `cantidad` (número entero mayor a cero). Un mismo producto puede aparecer en más de un ítem.
- El servidor copia en cada ítem el `nombre` y el precio (`precioUnitario`) del catálogo, y guarda el id del producto en `producto`. Si un producto no existe o su id no es válido, responde 400 indicando el ítem.
- El `total` (suma de `cantidad × precioUnitario`), el `estado` (`recibido`) y la fecha de creación (`createdAt`) los define el servidor. Los nombres, precios y totales enviados se ignoran.
- Los pedidos registrados antes del catálogo no tienen el campo `producto` en sus ítems.

### Estados

Valores que se envían y se guardan: `recibido`, `en_preparacion`, `listo`, `entregado`. Solo se puede pasar al estado siguiente.

### Formato de las respuestas

Éxito:

```json
{
  "data": {
    "_id": "6b123546f54b29932759f337",
    "cliente": "Juan Pérez",
    "items": [{ "producto": "6b1340a2f54b29932759f2aa", "nombre": "Hamburguesa", "cantidad": 2, "precioUnitario": 5000 }],
    "total": 10000,
    "estado": "recibido",
    "createdAt": "2026-12-04T03:36:38.791Z",
    "updatedAt": "2026-12-04T03:36:38.791Z"
  }
}
```

Error de validación (400):

```json
{
  "error": {
    "mensaje": "Los datos del pedido no son válidos.",
    "detalles": [{ "campo": "items[0].cantidad", "mensaje": "La cantidad debe ser un número entero mayor a cero." }]
  }
}
```

Producto inexistente al crear un pedido (400):

```json
{
  "error": {
    "mensaje": "Los datos del pedido no son válidos.",
    "detalles": [{ "campo": "items[1].productoId", "mensaje": "No existe un producto con ese id." }]
  }
}
```

Nombre de producto repetido (409):

```json
{
  "error": {
    "mensaje": "Ya existe un producto llamado \"hamburguesa\".",
    "detalles": [{ "campo": "nombre", "mensaje": "Ya existe un producto con ese nombre (sin distinguir mayúsculas ni acentos)." }]
  }
}
```

Transición de estado inválida (409):

```json
{
  "error": {
    "mensaje": "No se pueden saltear estados: el pedido está en \"recibido\" y solo puede pasar a \"en_preparacion\".",
    "detalles": { "estadoActual": "recibido", "estadoSolicitado": "listo", "estadoSiguiente": "en_preparacion" }
  }
}
```

## Tests

| Parte | Herramientas | Estado |
|---|---|---|
| Backend | **Jest**, **supertest** y **mongodb-memory-server** | Implementados |
| Frontend | **Vitest** y **React Testing Library** | Implementados |

### Backend

```bash
cd backend
npm install
npm test
```

No hace falta el archivo `.env` ni conexión a MongoDB Atlas. **La primera ejecución** descarga el binario de MongoDB (unos 75 MB, requiere internet) y lo guarda en `backend/node_modules/.cache/`; las siguientes funcionan sin conexión.

**Qué cubren** (106 tests: de integración, que hacen solicitudes HTTP reales a la API, y de la entrada en Vercel):

| Archivo | Contenido |
|---|---|
| `health.test.js` | `/api/health`, CORS y rutas inexistentes (404) |
| `health.conexion.test.js` | `/api/health` responde 200 con la base conectada y 503 sin conexión |
| `entradaVercel.test.js` | `index.js` (entrada en Vercel): exporta la app recién con la conexión abierta y atiende solicitudes |
| `entradaVercel.configuracion.test.js` | `index.js` sin `MONGODB_URI`: falla con un mensaje claro |
| `entradaVercel.deteccion.test.js` | Con la misma regla que Vercel (orden de archivos y que importen `express`), la entrada elegida es `index.js` y no `src/app.js` |
| `productos.test.js` | Alta, validaciones, nombres repetidos sin distinguir mayúsculas ni acentos (409), altas simultáneas, listado alfabético y cambio de precio |
| `pedidos.crear.test.js` | Precios tomados del catálogo, datos falsos enviados por el cliente, productos inexistentes, validaciones y precio guardado ante un cambio posterior del catálogo |
| `pedidos.listar.test.js` | Orden de los listados, pendientes sin los entregados y pedidos registrados antes del catálogo |
| `pedidos.estado.test.js` | Secuencia de estados, transiciones inválidas (409), datos inválidos (400), pedido inexistente (404) y dos solicitudes simultáneas |
| `aislamiento.test.js` | Que los tests no puedan conectarse a Atlas ni a la base real |

#### Base de datos de los tests (aislada de Atlas)

Los tests usan una **instancia temporal de MongoDB** que se crea en la propia computadora con `mongodb-memory-server`:

- **Se inicia** antes de los tests (`tests/setup/globalSetup.js`) y **se detiene** al terminar (`tests/setup/globalTeardown.js`).
- **Los datos se borran** antes de cada test, así cada caso empieza con la base vacía.
- **Nunca se conecta a Atlas:** `npm test` no carga `backend/.env`, la variable `MONGODB_URI` se borra antes de cargar la aplicación y cada conexión pasa por un control (`tests/setup/aislamiento.js`) que solo acepta un servidor local (`127.0.0.1`) con la base `foodtruck_test`.
- **Si la instancia no puede iniciarse**, los tests se detienen con error; no se intenta usar ninguna otra base.

#### Comprobar el aislamiento (PowerShell, desde `backend/`)

Con una cadena de Atlas definida en la terminal, los tests la ignoran y pasan igual:

```powershell
$env:MONGODB_URI = "mongodb+srv://usuario:clave@falso.mongodb.net/foodtruck"
npm test
Remove-Item Env:MONGODB_URI
```

Si la instancia temporal no puede iniciarse (versión inexistente), Jest se detiene sin ejecutar ningún test:

```powershell
$env:MONGOMS_VERSION = "99.99.99"
npm test
Remove-Item Env:MONGOMS_VERSION
```

Las variables creadas con `$env:` existen solo en esa ventana de PowerShell y desaparecen al cerrarla; `Remove-Item Env:NOMBRE` las borra sin cerrarla (`Test-Path Env:NOMBRE` debe responder `False`). **Borrá `MONGODB_URI` antes de usar `npm run dev` en la misma ventana:** Node no reemplaza una variable que ya existe con el valor de `.env`.

#### Aviso de `npm audit` (dependencias de desarrollo)

`npm audit` informa **5 avisos de severidad moderada** en `backend/` (18 paquetes afectados en el árbol de dependencias), en dos librerías que Jest usa internamente para buscar archivos:

| Aviso | Librería afectada |
|---|---|
| [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) | glob 10.5.0 |
| [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) | glob 13.0.7 |
| [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) | glob 10.5.0 y 13.0.7 |
| [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) | minimatch 9.0.9 |
| [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | minimatch 9.0.9 y 10.2.6 |

- Afectan **solo a las dependencias de desarrollo** (Jest): `npm audit --omit=dev` no informa vulnerabilidades en las dependencias de producción del backend, y el frontend no tiene avisos. La API (Express y Mongoose) no usa esas librerías y Jest no se ejecuta con la aplicación en funcionamiento.
- El aviso `GHSA-c6wh-w8c3-cv3g` apareció después de la primera revisión, que había informado 4.
- Se mantiene **Jest 30.5.2** (la última versión). La versión que sugiere `npm audit fix --force` (30.4.2) es anterior y, cuando se evaluó, no eliminaba los avisos. Tampoco se fuerzan versiones de glob o minimatch con `overrides`, porque podrían hacer fallar a Jest.
- **Deben revisarse cuando Jest publique una actualización** que use glob 14.0.6+ y minimatch 11.0.8+.

### Frontend

```bash
cd frontend
npm install
npm test
```

Requiere **Node.js 22.22.2 o superior dentro de la versión 22, o 24.15 o superior** (lo exige `jsdom`, que simula el navegador). No hace falta el backend ni el archivo `.env`: la API se simula en cada test y `VITE_API_URL` se define en `vite.config.js` solo para los tests. Los archivos de test no se incluyen en `npm run build`.

**Qué cubren** (123 tests, ubicados junto al código que prueban dentro de `frontend/src/`):

| Archivo | Contenido |
|---|---|
| `utils/validaciones.test.js` | Reglas compartidas: texto obligatorio, largo máximo y enteros mayores a cero |
| `utils/validarProducto.test.js` | Validación del formulario de productos y del cambio de precio |
| `utils/validarPedido.test.js` | Validación del formulario de pedidos, datos que se envían (solo producto y cantidad), subtotales y total estimado |
| `utils/estados.test.js` | Orden de los estados, textos legibles y estado siguiente |
| `utils/formato.test.js` | Formato de precios y fechas |
| `services/api.test.js` | Solicitudes a la API, errores del backend, falta de conexión y `VITE_API_URL` faltante |
| `services/servicios.test.js` | Rutas y cuerpos que envían los servicios de productos y pedidos |
| `hooks/useConsulta.test.jsx` | Carga, error, recarga y respuestas viejas que llegan tarde |
| `components/FormularioProducto.test.jsx` | Validaciones, alta, nombre repetido (409), errores de conexión y doble clic |
| `components/ListaProductos.test.jsx` | Carga, vacío, error y cambio de precio (Guardar, Enter, Escape, Cancelar, errores) |
| `components/FormularioPedido.test.jsx` | Estado del catálogo, total estimado, datos enviados (solo producto y cantidad), errores por ítem y doble clic |
| `components/ListaPedidos.test.jsx` | Carga, vacío, error, datos del pedido, botón de avance según el estado, errores (409) y doble clic |
| `App.test.jsx` | Las cuatro secciones de la página y la recarga de los listados de pedidos |

## Despliegue en Vercel

La aplicación se publica en **Vercel** como **dos proyectos** creados desde este mismo repositorio, y usa una base de producción propia en el mismo cluster de MongoDB Atlas.

| Proyecto en Vercel | *Root Directory* | Qué publica |
|---|---|---|
| Backend | `backend` | La API Express como una función de Vercel. La entrada es `backend/index.js` |
| Frontend | `frontend` | El sitio estático que genera Vite (`npm run build` → `dist/`) |

### Cómo funciona el backend en Vercel

- Vercel detecta Express y busca la entrada entre varios nombres de archivo, en este orden: `app`, `index`, `server`, `src/app`, `src/index` y `src/server` (`.js` y otras extensiones). **Solo acepta un archivo cuyo código importe `express` directamente** y se queda con el primero que lo cumpla. Por eso `backend/index.js` incluye `import 'express';`: sin esa línea, Vercel elegiría `src/app.js`, que no abre la conexión con MongoDB (la API funcionaría, pero `/api/health` respondería 503 y las consultas fallarían a los 10 s). Como `src/app.js` también importa `express`, el log del build muestra `Multiple entrypoints found: index.js, src/app.js. Using index.js.`, que confirma la entrada elegida. El test `entradaVercel.deteccion.test.js` reproduce esa regla.
- **`backend/index.js`**, la entrada de producción, valida las variables, se conecta a MongoDB, espera los índices y recién entonces exporta la app de `src/app.js`. Hasta que la conexión está lista, la API no atiende solicitudes.
- La conexión se abre **una vez por instancia** y la comparten todas las solicitudes que atiende esa instancia; no se abre una conexión por solicitud.
- `src/server.js` (con `app.listen`) se sigue usando en desarrollo (`npm run dev` y `npm start`).
- No hace falta `vercel.json`: Express define todas las rutas.

### Base de datos de producción (MongoDB Atlas)

**1. Usuario exclusivo para producción.** En *Security → Database Access* → **Add New Database User**:

1. *Authentication Method*: **Password**. Usuario, por ejemplo, `foodtruck_api_produccion`, con **Autogenerate Secure Password**. Guardar la contraseña en un lugar seguro.
2. *Database User Privileges*: **no** elegir ningún rol general (*Atlas admin*, *Read and write to any database*, *Only read any database*).
3. **Specific Privileges → Add Specific Privilege**: rol **`readWrite`**, base **`foodtruck_produccion`**, colección vacía (todas las de esa base).
4. **Restrict Access to Specific Clusters**: activado, solo el cluster del proyecto.
5. *Temporary User*: desactivado → **Add User**.

Con `readWrite` sobre `foodtruck_produccion` el usuario puede leer y escribir documentos y crear colecciones e índices (lo que necesita la API al iniciar), pero no puede entrar a otras bases (como `foodtruck`, la de desarrollo), listar las bases del cluster ni administrar usuarios.

**2. Acceso de red.** Las funciones de Vercel no tienen una IP fija, así que en *Security → Network Access* hay que permitir **`0.0.0.0/0`**. Atlas envía un correo de alerta por esta regla. El acceso queda protegido por el usuario y la contraseña de la base.

**3. Cadena de conexión.** En *Connect → Drivers*, copiar la cadena de ese usuario y escribir **`/foodtruck_produccion`** antes del `?`. Ese valor se carga **solo** en Vercel; nunca en el repositorio.

La base `foodtruck_produccion` se crea sola: en el primer inicio, la API crea las colecciones vacías y el índice de nombre único de los productos. No se copian datos de desarrollo.

### Variables de entorno en Vercel

Se cargan en cada proyecto, en *Settings → Environment Variables*, para los entornos *Production* y *Preview*. Un cambio de variable se aplica recién en el **siguiente deploy** (*Redeploy*).

| Proyecto | Variable | Valor |
|---|---|---|
| Backend | `MONGODB_URI` | Cadena del usuario de producción, con la base `foodtruck_produccion`. Marcarla como **sensible** |
| Backend | `CORS_ORIGIN` | URL pública del frontend, sin barra final (por ejemplo, `https://<proyecto-frontend>.vercel.app`) |
| Backend | `MONGOMS_DISABLE_POSTINSTALL` | `1`. Evita que la instalación descargue MongoDB (unos 75 MB), que solo se usa en los tests. No es obligatoria: si la descarga falla, la instalación no falla |
| Frontend | `VITE_API_URL` | URL pública del backend con `/api` (por ejemplo, `https://<proyecto-backend>.vercel.app/api`). Vite la incluye en el código **al compilar**: después de cambiarla hay que volver a desplegar el frontend. No es secreta: el navegador la ve |

`PORT` no se usa en Vercel.

### Versión de Node.js

Producción usa **Node.js 24.x**:

- **Backend:** lo fija `"engines": { "node": "24.x" }` en `backend/package.json` (Vercel le da prioridad sobre la configuración del proyecto).
- **Frontend:** se elige en *Settings → Build and Deployment → Node.js Version* → **24.x**.

### Pasos del despliegue

1. **Atlas:** crear el usuario de producción y permitir `0.0.0.0/0` (ver arriba).
2. **Proyecto backend:** en Vercel, *Add New → Project*, importar este repositorio, *Root Directory* `backend` (Vercel detecta Express). Cargar `MONGODB_URI`, `MONGOMS_DISABLE_POSTINSTALL` y, por ahora, `CORS_ORIGIN` con un valor provisorio. Desplegar.
3. **Revisar el log del deploy del backend:** el aviso `Multiple entrypoints found: index.js, src/app.js. Using index.js.`, Node.js 24.x, el mensaje `Mongodb-Memory-Server* postinstall skipped` y ningún error al cargar `index.js`.
4. **Verificar la API:** `https://<proyecto-backend>.vercel.app/api/health` → `{"data":{"estado":"ok"}}` y `/api/productos` → `{"data":[]}` (base nueva y vacía).
5. **Proyecto frontend:** importar el mismo repositorio con *Root Directory* `frontend` (Vercel detecta Vite), Node.js 24.x y `VITE_API_URL`. Desplegar.
6. **Cerrar CORS:** poner la URL del frontend en `CORS_ORIGIN` del backend y hacer *Redeploy* del backend.
7. **Cargar el catálogo inicial** desde la sección «Productos» del sitio publicado.
8. **Prueba integral** en el sitio publicado:
   - crear un pedido (con un nombre de cliente que lo identifique como prueba) y comprobar que el total lo calcula el servidor;
   - verlo en «Todos los pedidos» (primero) y en «Pedidos pendientes»;
   - avanzarlo hasta «Entregado» y comprobar que un doble clic no saltea estados y que un pedido entregado no tiene botón para avanzar;
   - revisar que la consola del navegador no muestre errores de CORS;
   - en Atlas, comprobar que los datos están en `foodtruck_produccion` y que `foodtruck` no cambió.

Los deploys de prueba (*Preview*) del frontend tienen otra URL, que no coincide con `CORS_ORIGIN`: no pueden usar la API de producción.

## Seguridad y limitaciones conocidas

Decisiones tomadas dentro del alcance académico del proyecto. No son problemas corregidos: describen cómo funciona hoy la aplicación.

- **Sin autenticación ni autorización.** La API no identifica a quien la usa: cualquier persona que conozca la URL del backend puede registrar productos, cambiar precios, crear pedidos y avanzar estados. No fue un requisito del proyecto.
- **CORS no reemplaza la autenticación.** El backend solo autoriza al frontend configurado en `CORS_ORIGIN`, lo que impide que otros sitios web usen la API desde el navegador. Pero CORS lo aplica el navegador: no impide las solicitudes hechas con otras herramientas (por ejemplo, `curl`).
- **Acceso de red de MongoDB Atlas abierto (`0.0.0.0/0`).** Las funciones de Vercel no tienen una IP fija, así que Atlas acepta conexiones desde cualquier dirección. El acceso a los datos queda protegido por el usuario y la contraseña de la base.
- **Usuario de producción con permisos mínimos.** El usuario que usa el backend en Vercel tiene el rol `readWrite` solo sobre la base `foodtruck_produccion`: no puede leer ni modificar otras bases del cluster (como `foodtruck`, la de desarrollo) ni administrar usuarios.
- **Credenciales fuera del repositorio.** La cadena de conexión se carga solo en `backend/.env` (desarrollo) y en las variables de entorno de Vercel (producción). Los archivos `.env` están excluidos por `.gitignore`.
- **Errores internos sin detalles.** Ante un error no previsto, la API responde 500 con un mensaje genérico; el detalle queda solo en los registros del servidor.

## Enlaces

- Repositorio: https://github.com/EmiMoreno17/Pedidos-Foodtruck
- Backend (API) en Vercel: https://pedidos-foodtruck.vercel.app — usa la base `foodtruck_produccion` de MongoDB Atlas.
- Health check: https://pedidos-foodtruck.vercel.app/api/health
- Frontend en Vercel: **pendiente de verificación.** La URL del deploy actual requiere iniciar sesión en Vercel; se publicará aquí el dominio de producción del proyecto frontend.

## Problemas conocidos

### `querySrv ECONNREFUSED` al conectar con Atlas (Windows)

**Síntoma:** el backend no inicia y muestra:

```
No se pudo iniciar el servidor: querySrv ECONNREFUSED _mongodb._tcp.cluster0.xxxxx.mongodb.net
```

**Causa:** las cadenas `mongodb+srv://` requieren una consulta DNS de tipo SRV. En algunas instalaciones de Windows, Node.js no logra leer los servidores DNS del sistema y consulta a `127.0.0.1`, donde no hay ningún servidor DNS. Windows resuelve bien el nombre; el problema es solo de Node.

**Solución (comprobada):** usar en `MONGODB_URI` la cadena de conexión **estándar** (`mongodb://`), que lista los servidores del cluster y no necesita la consulta SRV. Atlas la muestra en *Connect → Drivers* eligiendo una versión antigua del driver de Node.js (por ejemplo, 2.2.12). Tiene esta forma:

```
mongodb://usuario:password@host-00:27017,host-01:27017,host-02:27017/foodtruck?ssl=true&replicaSet=atlas-xxxxxx-shard-0&authSource=admin&retryWrites=true&w=majority
```
