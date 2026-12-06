# CLAUDE.md

## 1. Descripción del proyecto

Estamos desarrollando una aplicación web full-stack para gestionar
los pedidos de un Food Truck.

La aplicación permitirá registrar pedidos, consultar los pedidos
existentes, visualizar los pedidos pendientes y avanzar sus estados
de preparación.

El desarrollo debe respetar los requisitos funcionales y técnicos
definidos para el proyecto integrador.

## 2. Stack tecnológico

Utilizar exclusivamente el stack MERN:

- MongoDB Atlas: base de datos en la nube.
- Mongoose: modelado y conexión con MongoDB Atlas.
- Express: framework para el backend.
- React: biblioteca para el frontend.
- Node.js: entorno de ejecución del backend.

## 3. Estructura del proyecto

El repositorio debe contener dos carpetas principales:

- `backend/`: API REST, conexión con MongoDB, modelos, lógica
  de negocio y pruebas.
- `frontend/`: interfaz de usuario y consumo de la API.

### Backend

Organizar el código utilizando las siguientes capas:

- `routes/`: definición de rutas y endpoints.
- `controllers/`: recepción de solicitudes y envío de respuestas.
- `services/`: lógica de negocio y reglas del sistema.
- `models/`: modelos y esquemas de Mongoose.
- `config/`: configuración y conexión con la base de datos.

Puntos de entrada del backend:

- `src/server.js`: desarrollo (`npm run dev` / `npm start`). Conecta
  con MongoDB y después hace `app.listen()`.
- `index.js` (raíz de `backend/`): producción en Vercel. Conecta con
  MongoDB una vez por instancia (con `await` de nivel superior) y
  recién después exporta la app de `src/app.js`. No se usa
  `vercel.json`.
- Vercel elige la entrada por orden de nombre (`app`, `index`,
  `server`, `src/app`, `src/index`, `src/server`) y solo acepta un
  archivo que importe `express` directamente. Por eso `index.js`
  incluye `import 'express';`; sin esa línea, Vercel usaría
  `src/app.js` y la API funcionaría sin conexión a MongoDB. Lo
  comprueba `tests/entradaVercel.deteccion.test.js`.

### Frontend

Organizar los componentes y funcionalidades de React de manera
modular.

Utilizar una capa de servicios para centralizar las solicitudes
HTTP al backend.

## 4. Modelo principal: Pedido

El sistema tendrá un modelo principal llamado `Pedido`, compuesto
por los siguientes campos:

- cliente
- items:
  - producto
  - nombre
  - cantidad
  - precioUnitario
- total
- estado
- fecha

El total debe calcularse en el backend a partir de los ítems
del pedido.

### Definición de los campos

| Campo | Tipo | Reglas |
|---|---|---|
| `cliente` | texto | Obligatorio. Un único campo con nombre y apellido (por ejemplo, `"Juan Pérez"`). Máximo 50 caracteres. |
| `items` | lista | Obligatoria. Al menos un ítem. Un mismo producto puede aparecer en más de un ítem. |
| `items[].producto` | referencia | Id del `Producto` del catálogo. Los pedidos registrados antes del catálogo no lo tienen. |
| `items[].nombre` | texto | Copiado del catálogo al crear el pedido. Máximo 50 caracteres. |
| `items[].cantidad` | entero | Obligatoria. Número entero mayor a cero. |
| `items[].precioUnitario` | entero | Copiado del catálogo al crear el pedido (precio aplicado en la compra). Número entero mayor a cero. |
| `total` | entero | Calculado por el backend: suma de `cantidad × precioUnitario`. Sin redondeo, porque todos los valores son enteros. |
| `estado` | texto | Uno de: `recibido`, `en_preparacion`, `listo`, `entregado`. |
| `fecha` | fecha | Se usa `createdAt`, generado por las marcas de tiempo automáticas de Mongoose (`timestamps`). |

Los estados se guardan con su valor interno (`en_preparacion`).
El texto para mostrar en pantalla (por ejemplo, "En preparación")
se define únicamente en el frontend.

## 4.1. Modelo: Producto (catálogo)

| Campo | Tipo | Reglas |
|---|---|---|
| `nombre` | texto | Obligatorio. Máximo 50 caracteres. Único sin distinguir mayúsculas ni acentos. |
| `precio` | entero | Obligatorio. Número entero mayor a cero. |
| `createdAt` / `updatedAt` | fecha | Marcas de tiempo automáticas de Mongoose. |

El catálogo es la única fuente de verdad de los precios. El nombre y
el precio de cada producto se copian en el pedido al momento de la
compra, para que un cambio de precio posterior no altere los pedidos
ya registrados.

## 5. Reglas de negocio

Implementar los siguientes endpoints de negocio:

### Crear un pedido

- Requiere un cliente y al menos un ítem válido.
- Las cantidades y los precios unitarios deben ser mayores a cero.
- El total debe calcularse en el backend.
- No aceptar el total enviado por el frontend como valor válido.
- El estado inicial debe ser `recibido`.
- Registrar la fecha de creación.
- Existe un único endpoint de creación (`POST`), que aplica todas
  estas validaciones. No habrá un segundo endpoint de creación
  sin validaciones.
- Cada ítem se envía como `{ productoId, cantidad }`. El backend
  obtiene el nombre y el precio de cada producto desde el catálogo
  en MongoDB y los guarda en el pedido.
- No confiar en precios, nombres ni totales enviados por el
  frontend: se ignoran.
- Si un producto no existe o su id no es válido, rechazar el
  pedido con 400 indicando el ítem.

### Catálogo de productos

- Registrar productos con nombre y precio válidos (ver 4.1).
- Rechazar con 409 un nombre que ya exista, sin distinguir
  mayúsculas ni acentos.
- Listar los productos ordenados alfabéticamente.
- Permitir modificar el precio de un producto. La modificación
  no altera los pedidos ya registrados.
- No se eliminan ni desactivan productos (no fue solicitado).

### Avanzar el estado de un pedido

Los estados deben avanzar exclusivamente en este orden:

`recibido → en_preparacion → listo → entregado`

- El frontend envía el estado destino en el cuerpo de la
  solicitud (por ejemplo, `{ "estado": "listo" }`) y el backend
  verifica que sea exactamente el estado siguiente al actual.
- No permitir saltar estados.
- No permitir retroceder estados.
- No permitir avanzar un pedido que ya está entregado.
- Informar claramente los errores de transición.
- Proteger el avance contra solicitudes simultáneas (por ejemplo,
  dos clics a la vez): actualizar el pedido solo si su estado
  sigue siendo el que se leyó. Si cambió, responder con error
  en lugar de saltar un estado.

### Listar pedidos pendientes

- Mostrar todos los pedidos cuyo estado no sea `entregado`.
- Ordenarlos desde el más antiguo hasta el más nuevo
  (`createdAt` ascendente).

### Operaciones adicionales del modelo

Además de los endpoints de negocio, permitir crear y listar
pedidos.

- La creación es el mismo endpoint `POST` de "Crear un pedido".
- El listado de todos los pedidos se ordena del más nuevo al
  más antiguo (`createdAt` descendente).

## 6. Reglas para el desarrollo

- Antes de modificar o crear código, analizar el proyecto existente.
- Antes de implementar una funcionalidad, presentar un plan
  detallado y esperar mi aprobación.
- Trabajar de manera incremental, siguiendo las historias de
  usuario definidas en Trello.
- No implementar funcionalidades que no hayan sido solicitadas.
- No modificar el alcance del proyecto por iniciativa propia.
- No instalar paquetes ni dependencias sin solicitar autorización.
- No modificar ni eliminar tests para conseguir que pasen.
- No ocultar errores ni utilizar soluciones temporales para
  aparentar que una funcionalidad funciona.
- Explicar las decisiones técnicas importantes.
- Priorizar un código claro, modular y fácil de mantener.

## 7. Backend y API

- Respetar la separación entre rutas, controladores, servicios
  y modelos.
- Utilizar códigos HTTP adecuados para cada respuesta.
- Mantener un formato consistente para las respuestas exitosas
  y los errores.
- Validar los datos recibidos antes de ejecutar la lógica
  de negocio.
- Manejar adecuadamente los errores y las excepciones.

### Validaciones

- Validar a mano en la capa `services/`, complementado con los
  validadores del esquema de Mongoose.
- No usar librerías de validación adicionales.

### Rutas y códigos HTTP

Cada ruta se implementa en la etapa de su historia de usuario.

| Método y ruta | Uso | Respuestas |
|---|---|---|
| `GET /api/health` | Verificar que el servidor está en funcionamiento y conectado a MongoDB | 200 `{ "data": { "estado": "ok" } }` · 503 sin conexión con la base de datos |
| `POST /api/productos` | Registrar un producto (cuerpo: `{ nombre, precio }`) | 201 creado · 400 datos inválidos · 409 nombre repetido |
| `GET /api/productos` | Listar el catálogo (orden alfabético) | 200 |
| `PATCH /api/productos/:id` | Modificar el precio (cuerpo: `{ precio }`) | 200 · 400 id o precio inválido · 404 no existe |
| `POST /api/pedidos` | Crear un pedido (cuerpo: `{ cliente, items: [{ productoId, cantidad }] }`) | 201 creado · 400 datos inválidos o producto inexistente |
| `GET /api/pedidos` | Listar todos los pedidos | 200 |
| `GET /api/pedidos/pendientes` | Listar pedidos pendientes | 200 |
| `PATCH /api/pedidos/:id/estado` | Avanzar el estado (cuerpo: `{ "estado": "<estado destino>" }`) | 200 avanzado · 400 id inválido, estado faltante o inexistente · 404 no existe · 409 transición inválida (saltar, retroceder o pedido ya entregado) o estado modificado por otra solicitud |

Cualquier error no previsto responde 500.

### Formato de las respuestas

- Éxito: `{ "data": ... }`
- Error: `{ "error": { "mensaje": "...", "detalles": ... } }`

`detalles` es opcional y se usa, por ejemplo, para indicar qué
campos no pasaron la validación.

- Errores de validación (400): `detalles` es una lista de
  `{ "campo": "...", "mensaje": "..." }`.
- Transiciones de estado inválidas (409): `detalles` es un objeto
  `{ "estadoActual", "estadoSolicitado", "estadoSiguiente" }`
  (`estadoSiguiente` es `null` si el pedido ya fue entregado).
- Nombre de producto repetido (409): `detalles` es una lista de
  `{ "campo": "nombre", "mensaje": "..." }`, igual que los errores
  de validación, para mostrarlo junto al campo.
- `PATCH /api/productos/:id` solo modifica el precio: cualquier otro
  dato recibido se ignora.
- Solicitar el mismo estado en el que ya está el pedido también
  es una transición inválida (409).

## 8. Frontend

- Utilizar React con Vite.
- Mostrar los estados con texto legible (por ejemplo,
  `en_preparacion` → "En preparación"). Esta conversión se
  define únicamente en el frontend.
- Consumir la API mediante una capa de servicios.
- No colocar directamente las solicitudes HTTP dentro de
  los componentes.
- Contemplar los estados de carga, vacío y error.
- Mostrar mensajes claros al usuario.
- Mantener una interfaz sencilla y funcional.

## 9. Testing

Herramientas:

- Backend: Jest, supertest y mongodb-memory-server (instancia
  temporal de MongoDB, aislada de Atlas: los tests nunca se
  conectan a la base real).
- Frontend: Vitest y React Testing Library.

Las pruebas automáticas se implementan en una etapa final,
después de las historias de usuario. Hasta entonces, cada
historia se verifica manualmente (solicitudes a la API o prueba
en pantalla) y se informa el resultado obtenido.

Los tests se desarrollan y ejecutan antes del merge, en una rama
propia (los del backend en `feature/backend-tests` y los del
frontend en `feature/frontend-tests`, ver sección 12).

- Implementar pruebas para los endpoints de negocio.
- Contemplar los casos exitosos y los casos borde.
- Implementar pruebas de componentes del frontend.
- Una vez que existan pruebas, ejecutarlas después de cada
  implementación.
- Si una prueba falla, investigar la causa real antes de
  modificar el código.
- Nunca modificar una prueba únicamente para que pase.

## 10. Seguridad y variables de entorno

- No incluir contraseñas, claves, tokens ni credenciales
  en el código.
- Utilizar variables de entorno para la configuración sensible.
- Mantener los archivos `.env` fuera del repositorio.
- Incluir un archivo `.env.example` con los nombres de las
  variables necesarias y valores de ejemplo.
- Verificar que `.env` esté incluido en `.gitignore`.

Variables de entorno del proyecto:

| Archivo | Variable | Uso |
|---|---|---|
| `backend/.env` | `PORT` | Puerto del servidor (por defecto 3000) |
| `backend/.env` | `MONGODB_URI` | Cadena de conexión de MongoDB Atlas |
| `backend/.env` | `CORS_ORIGIN` | Origen del frontend autorizado a consumir la API (por ejemplo, `http://localhost:5173`) |
| `frontend/.env` | `VITE_API_URL` | URL base de la API (por ejemplo, `http://localhost:3000/api`). No se escribe a mano en el código |

Las variables `VITE_` quedan incluidas en el código que recibe el
navegador: nunca deben contener secretos.

### Producción (Vercel)

Dos proyectos de Vercel desde el mismo repositorio: *Root Directory*
`backend` y `frontend`. Las variables se cargan en Vercel, nunca en
el repositorio.

| Proyecto | Variable | Uso |
|---|---|---|
| Backend | `MONGODB_URI` | Cadena de Atlas de un usuario con rol `readWrite` solo sobre la base `foodtruck_produccion` (independiente de `foodtruck`, la de desarrollo). Sensible |
| Backend | `CORS_ORIGIN` | URL pública del frontend en Vercel |
| Backend | `MONGOMS_DISABLE_POSTINSTALL` | `1`: evita descargar MongoDB (solo para tests) al instalar |
| Frontend | `VITE_API_URL` | URL pública del backend con `/api`. Se incluye al compilar: cambiarla exige un nuevo deploy |

- Atlas permite `0.0.0.0/0` en *Network Access* porque Vercel no
  tiene IP fija.
- Los datos de desarrollo no se copian a producción. El catálogo
  inicial se carga desde la interfaz publicada.
- Node.js 24.x en ambos proyectos (backend: `engines` en
  `package.json`; frontend: configuración del proyecto en Vercel).

## 11. Forma de trabajo con Claude

Los criterios de aceptación de cada historia están en la
descripción de su tarjeta en el tablero de Trello
"Food Truck Tablero".

Las tarjetas avanzan por las listas del tablero:
`backlog → Por hacer → En progreso → En revisión → Hecho`.

Para cada historia de usuario:

1. Analizar la historia y sus criterios de aceptación.
2. Revisar el código existente y las dependencias.
3. Presentar un plan de implementación.
4. Esperar mi aprobación antes de escribir código.
5. Implementar únicamente lo aprobado.
6. Ejecutar y revisar los tests correspondientes (o, hasta la
   etapa de testing, verificar manualmente).
7. Informar qué archivos fueron creados o modificados.
8. Explicar los resultados y los problemas encontrados.

El usuario toma las decisiones finales sobre el alcance,
la arquitectura y las funcionalidades del proyecto.

## 12. Git

- Realizar un commit por historia de usuario.
- No hacer commits sin la aprobación del usuario.
- La rama principal del proyecto es `master`. No renombrarla.
- El backend se desarrolló directamente en `master`.
- El frontend se desarrolla en la rama `frontend`, creada a partir
  de `master`. Allí se hacen los commits de la etapa base del
  frontend y de sus historias de usuario.
- El cambio de backend necesario para el frontend (habilitar CORS)
  también se hace en la rama `frontend`.
- Los tests del backend se desarrollan en la rama
  `feature/backend-tests`, creada a partir de `frontend` (que ya
  contiene el catálogo de productos). Con la aprobación del
  usuario, se mergea en `frontend`.
- Los tests del frontend se desarrollan en la rama
  `feature/frontend-tests`, creada a partir de `frontend`. Con la
  aprobación del usuario, se mergea en `frontend`.
- La adaptación para el despliegue en Vercel se desarrolla en la
  rama `feature/deploy-vercel`, creada a partir de `master` (que ya
  contiene la versión final integrada). Con la aprobación del
  usuario, se mergea en `master`.
- La corrección de la entrada de Express en Vercel (`index.js`
  importa `express`) se hizo en la rama `fix/entrada-vercel`,
  creada a partir de `master`. Con la aprobación del usuario, se
  mergeó en `master`.
- Antes del merge, la rama debe tener sus tests desarrollados y
  ejecutados (ver sección 9).
- Cuando el frontend esté terminado y el usuario lo apruebe,
  mergear la rama `frontend` en `master`.
- No mergear ninguna rama sin la aprobación del usuario.

## 13. Comandos del proyecto

### Backend (desde `backend/`)

Requiere Node.js 24 (la versión de producción) y un archivo
`backend/.env` creado a partir de `backend/.env.example`.

- `npm install`: instala las dependencias.
- `npm run dev`: inicia el servidor en modo desarrollo
  (se reinicia al guardar cambios).
- `npm start`: inicia el servidor.
- `npm test`: ejecuta los tests del backend con una instancia
  temporal de MongoDB (no usa `.env` ni Atlas).

### Frontend (desde `frontend/`)

Requiere un archivo `frontend/.env` creado a partir de
`frontend/.env.example`, y el backend en funcionamiento.

- `npm install`: instala las dependencias.
- `npm run dev`: inicia la aplicación en http://localhost:5173.
- `npm run build`: genera la versión de producción en `dist/`.
- `npm run lint`: revisa el código con ESLint.
- `npm run preview`: sirve localmente la versión de `dist/`.
- `npm test`: ejecuta los tests del frontend con Vitest (no usa
  `.env` ni el backend; requiere Node.js 22.22.2 o superior, o
  24.15 o superior).
