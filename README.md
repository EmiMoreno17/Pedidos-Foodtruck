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

- **Node.js 22.9 o superior** (incluye npm). Verificar con `node --version`.
- **Una cuenta de MongoDB Atlas** con:
  - un cluster creado;
  - un **usuario de base de datos** (*Security → Database Access*) con permiso de lectura y escritura. No es el mismo usuario con el que se inicia sesión en Atlas;
  - la **IP de la computadora habilitada** (*Security → Network Access*).
- Recomendado: **Visual Studio Code**. Al abrir el proyecto sugiere instalar la extensión de ESLint.

## Estructura del repositorio

```
├── backend/                  API REST
│   ├── .env.example          variables de entorno de ejemplo
│   └── src/
│       ├── config/           lectura de variables de entorno y conexión a MongoDB
│       ├── models/           esquemas de Mongoose del Pedido y del Producto
│       ├── services/         lógica de negocio y validaciones
│       ├── controllers/      reciben la solicitud y arman la respuesta
│       ├── routes/           definición de los endpoints
│       ├── middlewares/      ruta inexistente (404) y manejo central de errores
│       ├── utils/            error con código HTTP y validaciones compartidas
│       ├── app.js            configuración de Express
│       └── server.js         conexión a la base e inicio del servidor
├── frontend/                 interfaz web
│   ├── .env.example          variables de entorno de ejemplo
│   └── src/
│       ├── services/         todas las llamadas HTTP a la API
│       ├── hooks/            carga de datos con estados de carga y error
│       ├── components/       componentes de React
│       └── utils/            textos de los estados y formatos de precio y fecha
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
| `frontend/` | `npm run dev` | Inicia la aplicación en modo desarrollo |
| `frontend/` | `npm run build` | Genera la versión de producción en `frontend/dist/` |
| `frontend/` | `npm run preview` | Sirve localmente la versión de `dist/` |
| `frontend/` | `npm run lint` | Revisa el código con ESLint |

## API

URL base: `http://localhost:3000/api`

| Método y ruta | Uso | Cuerpo | Respuestas |
|---|---|---|---|
| `GET /health` | Verificar que el servidor funciona | — | 200 |
| `POST /productos` | Registrar un producto en el catálogo | `{ nombre, precio }` | 201 creado · 400 datos inválidos · 409 nombre repetido |
| `GET /productos` | Listar el catálogo (orden alfabético) | — | 200 |
| `PATCH /productos/:id` | Modificar el precio de un producto | `{ precio }` | 200 · 400 id o precio inválido · 404 no existe |
| `POST /pedidos` | Crear un pedido | `{ cliente, items: [{ productoId, cantidad }] }` | 201 creado · 400 datos inválidos o producto inexistente |
| `GET /pedidos` | Listar todos los pedidos (del más nuevo al más antiguo) | — | 200 |
| `GET /pedidos/pendientes` | Listar los pedidos no entregados (del más antiguo al más nuevo) | — | 200 |
| `PATCH /pedidos/:id/estado` | Avanzar al estado siguiente | `{ estado: "<estado siguiente>" }` | 200 · 400 id o estado inválido · 404 no existe · 409 transición inválida |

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

Herramientas definidas:

- Backend: **Jest** y **supertest**.
- Frontend: **Vitest** y **React Testing Library**.

Estado actual: **pendiente**. Los tests se incorporan en la etapa de testing; en ese momento se documentan aquí los comandos para ejecutarlos.

## Enlaces

- Repositorio: pendiente.
- Despliegue: pendiente.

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
