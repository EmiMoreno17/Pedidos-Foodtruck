# Prompts principales del proyecto

Prompts principales que se usaron con Claude Code para desarrollar la aplicación, ordenados por etapa. 

En todas las etapas se siguió la misma forma de trabajo: primero análisis y plan, después aprobación explícita y recién entonces implementación, verificación y commit.

## 1. Backend

### Planificación inicial

Presenta la aplicación y sus reglas de negocio, y pide un análisis y un plan por etapas antes de escribir código.

```text
Quiero desarrollar una aplicación web full-stack para gestionar los
pedidos de un Food Truck utilizando el stack MERN.

Antes de comenzar, necesito que analices el contexto del proyecto.

El sistema tendrá las siguientes características:

- Un modelo principal llamado Pedido.
- Cada pedido tendrá cliente, ítems, total, estado y fecha.
- Los ítems tendrán nombre, cantidad y precio unitario.
- El backend calculará automáticamente el total.
- Los estados serán: recibido, en preparación, listo y entregado.

El sistema tendrá tres endpoints de negocio:

1. Crear un pedido con validaciones y cálculo automático del total.
2. Avanzar el estado de un pedido respetando la secuencia establecida.
3. Listar los pedidos pendientes, excluyendo los entregados y
   ordenándolos del más antiguo al más nuevo.

Además, permitirá crear y listar pedidos mediante operaciones
básicas del modelo.

Por ahora NO escribas código ni crees archivos.

Necesito que:
1. Analices los requisitos.
2. Identifiques las decisiones técnicas que debemos tomar.
3. Detectes posibles ambigüedades.
4. Me propongas una planificación por etapas.
5. Expliques qué responsabilidades tendrá el backend y el frontend.

Esperá mi aprobación antes de continuar.
```

### Análisis del CLAUDE.md

Pide revisar el CLAUDE.md y la estructura del proyecto, y armar un plan siguiendo las historias de usuario de Trello.

```text
Quiero que leas y analices el archivo CLAUDE.md y revises la estructura actual del proyecto.

Por ahora NO escribas código, NO crees archivos, NO instales dependencias y NO modifiques nada.

Necesito que me informes:

1. Qué entendiste del objetivo de la aplicación.
2. Qué arquitectura y tecnologías debemos utilizar.
3. Qué funcionalidades y reglas de negocio identificaste.
4. Qué estructura de carpetas proponés.
5. Qué aspectos del CLAUDE.md podrían necesitar aclaración o mejora.

Al finalizar, presentá un plan de trabajo por etapas, siguiendo las historias de usuario de Trello.

Esperá mi aprobación antes de realizar cualquier cambio.
```

### Base del backend

Instalación de Express y Mongoose, endpoint de salud y primer commit. (2026-12-03)

```text
1. instala express y mongoose
2. agrega /api/health
3.  hace un commit "Base del Backend"
```

### Catálogo de productos

Cambio de la lógica de negocio: los precios salen de un catálogo en MongoDB y el backend es la única fuente de verdad. (2026-12-04)

```text
Quiero realizar una modificación en la lógica de negocio de la aplicación Food Truck.

## 1. Objetivo

Actualmente, el cliente puede enviar o seleccionar libremente el precio unitario de los productos al crear un pedido.

Esto representa un problema porque el precio de un producto no debería ser definido ni modificado por el cliente.

Quiero implementar un catálogo de productos que permita administrar los productos disponibles y sus precios.

## 2. Comportamiento esperado

La aplicación debe permitir:

- Registrar productos con nombre y precio.
- Consultar y listar los productos disponibles.
- Seleccionar productos al momento de crear un pedido.
- Indicar la cantidad de cada producto.

El precio unitario debe obtenerse desde el catálogo almacenado en MongoDB.

El frontend no debe permitir que el cliente establezca libremente el precio unitario.

El backend debe consultar el precio real de cada producto y utilizarlo para calcular el total del pedido.

## 3. Reglas de negocio

- Cada producto debe tener un nombre y un precio válido.
- El precio debe ser mayor que cero.
- La cantidad solicitada debe ser mayor que cero.
- El pedido debe contener al menos un producto.
- El backend debe obtener los precios desde la base de datos.
- No debe confiar en los precios enviados por el frontend.
- El total debe calcularse en el backend multiplicando el precio real por la cantidad de cada producto.
- Se debe conservar la lógica actual de estados del pedido.
- Los pedidos deben guardar el precio unitario aplicado al momento de la compra, para que una modificación posterior del precio del producto no altere pedidos anteriores.

## 4. Restricciones

- Revisar primero el código existente y el CLAUDE.md.
- Mantener la arquitectura actual del proyecto.
- Respetar la separación entre routes, controllers, services y models.
- No modificar funcionalidades que no estén relacionadas con este cambio.
- No instalar dependencias sin mi autorización.
- No eliminar ni modificar tests para conseguir que pasen.
- Mantener el funcionamiento de los tres endpoints de negocio existentes.
- No realizar cambios en main sin mi autorización.

## 5. Análisis solicitado

Antes de escribir código, necesito que:

1. Analices cómo está implementado actualmente el modelo Pedido.
2. Revises cómo se crea un pedido y cómo se calcula su total.
3. Identifiques qué componentes del frontend permiten seleccionar o enviar precios.
4. Determines qué cambios son necesarios en el backend y frontend.
5. Identifiques si es necesario crear un nuevo modelo Producto y sus endpoints.
6. Analices cómo afecta esta modificación a los tests existentes.
7. Evalúes cómo mantener la compatibilidad con los pedidos ya registrados.

## 6. Formato de respuesta

Presentame un plan de implementación ordenado por etapas.

Para cada etapa indicá:
- Archivos que habría que modificar o crear.
- Cambios propuestos.
- Tests que habría que agregar o actualizar.
- Posibles problemas de compatibilidad.

## 7. Criterio de terminado

La modificación debe garantizar que ningún precio enviado desde el frontend pueda alterar el precio real almacenado en el catálogo.

El backend debe ser la única fuente de verdad para los precios y el cálculo del total.

IMPORTANTE: por ahora solamente quiero el análisis y el plan de implementación. No modifiques archivos ni escribas código hasta que revise y apruebe el plan.
```

### Tests del backend: planificación

Pide usar mongodb-memory-server para que los tests no toquen la base real.

```text
1. instala todas las herrameintas de test en su ultima version.
2Prefiero utilizar mongodb-memory-server para las pruebas
de integración del backend.

Quiero que los tests utilicen una instancia temporal de
MongoDB, completamente independiente de la base de datos
de desarrollo y producción.

La configuración debe garantizar que:
- Los tests no puedan conectarse a la base real foodtruck.
- La instancia temporal se inicie antes de ejecutar las pruebas.
- Los datos se limpien entre casos de prueba.
- La instancia se cierre correctamente al finalizar.
- Los tests puedan ejecutarse mediante un comando npm test.

No instales la dependencia todavía.
Primero presentame el plan de implementación y los cambios
necesarios en la configuración actual.
3. no crees la tarjeta en trello
```

### Tests del backend: decisiones

Decisiones sobre las versiones de Jest y controles de aislamiento de la base temporal.

```text
Estoy de acuerdo con las siguientes decisiones:

1. Jest
- Mantener Jest 30.5.2.
- No bajar a 30.4.2.
- No utilizar overrides para forzar versiones de glob o minimatch.
- Documentar las vulnerabilidades detectadas por npm audit en el README, indicando que afectan dependencias de desarrollo y que deberán revisarse cuando exista una actualización compatible.

2. MongoDB Memory Server
Autorizo incorporar mongodb-memory-server y aplicar el plan de implementación propuesto, siempre que se respeten los controles de aislamiento:
- No conectarse a Atlas durante los tests.
- Utilizar exclusivamente la instancia temporal.
- Limpiar los datos entre pruebas.
- Cerrar correctamente la instancia al finalizar.
- Si falla la inicialización, detener los tests sin recurrir a otra base de datos.
- Documentar cómo ejecutar los tests.

3. Forma de trabajo
Antes de realizar los cambios, mostrame el plan definitivo de archivos que vas a modificar, crear o instalar, incluyendo los comandos que vas a ejecutar.
No modifiques los tests existentes para ocultar errores ni cambies funcionalidades ajenas a esta tarea.
Una vez aprobado ese plan, podés implementar los cambios. Al finalizar, informame qué modificaste, qué dependencias instalaste y qué resultados obtuviste al ejecutar los tests.
```

## 2. Frontend

### Arranque del frontend

Pide planificar el frontend con React + Vite: capa de servicios, variable VITE_API_URL, componentes, validaciones y flujo de Git.

```text
Vamos a comenzar la etapa de frontend de la aplicación del Food Truck.

Antes de hacer cualquier cosa:
1. Leé el CLAUDE.md, en especial la sección 12 (Git), y respetá esa forma de trabajo.
2. Revisá el backend ya implementado: rutas, controllers, códigos HTTP y formato de las respuestas (éxito y error).
3. Leé en el tablero "Food Truck Tablero" de Trello las historias de usuario del frontend y sus criterios de aceptación.

Por ahora NO escribas código, NO crees archivos, NO instales dependencias y NO cambies de rama.

Requisitos del frontend:
- React con Vite, dentro de la carpeta frontend/.
- Una capa de servicios (por ejemplo, src/services/) que centralice todas las llamadas HTTP al backend.
- La URL de la API debe salir de una variable de entorno de Vite (VITE_API_URL), nunca escrita a mano en los componentes.
- Componentes modulares: formulario para crear un pedido (cliente y varios ítems), listado de pedidos y listado de pedidos pendientes con un botón para avanzar el estado.
- El estado se guarda en la base de datos con valores como "en_preparacion", pero en pantalla se muestra con texto legible ("En preparación").
- El total lo calcula el backend: el frontend puede mostrar una vista previa, pero no lo envía como valor válido.
- Validaciones en el formulario coherentes con el backend: cliente obligatorio, textos de 50 caracteres como máximo, cantidades y precios enteros mayores a cero.
- Evitar el doble clic en "Avanzar" (deshabilitar el botón mientras se procesa la solicitud).
- Mostrar claramente los mensajes de error que devuelve el backend, incluidos los errores de transición de estado.
- Pedidos ordenados según lo definido en el CLAUDE.md.
- No agregues librerías extra (router, axios, UI kits, etc.) sin preguntarme antes.
- Verificá si el backend necesita habilitar CORS para el frontend y, si hace falta, proponelo.

Necesito que me presentes:
1. Los comandos que vas a usar para crear el proyecto con Vite.
2. La estructura de carpetas propuesta para frontend/.
3. Los componentes y servicios que vas a crear y qué hace cada uno.
4. Cómo vas a manejar los estados de carga, error y éxito.
5. Un plan por etapas, una por historia de usuario de Trello, indicando en cada una qué tarjeta se mueve y cuándo hacés el commit.
6. Dudas o ambigüedades que encuentres.

Al comenzar la implementación, trabajá en la rama "frontend" y cuando todo esté listo y probado, mergeala a master, como dice el CLAUDE.md.

Esperá mi aprobación antes de realizar cualquier cambio.
```

### Decisiones del frontend

Respuestas a las dudas del plan: CORS, ESLint, botón de actualizar, una sola página y tests antes del merge.

```text
1. usa el paquete cors.
2. trabaja con cors en la rama del frontend.
3. dejalo a ESLint
4.agrega boton de actualizar.
5. unsa sola pagina conn las tres secciones una deajo de otra
6. esta bien
7. los tests se desarrollan y ejecutan antes del merge, en la misma rama de la funcionalidad
```

### README y configuración compartida

Pide crear el README del proyecto y la recomendación de extensiones de VS Code. (2026-12-04)

```text
apruebo el commit "base del frontend". 


Me parece conveniente implementar ambas propuestas.

1. Crear .vscode/extensions.json con la recomendación de ESLint, siempre que esa extensión y la configuración de lint estén correctamente preparadas en el proyecto.

2. Crear un README.md en la raíz que documente cómo instalar, configurar, ejecutar y probar la aplicación desde cero.

El README debe incluir:
- Descripción y objetivo del proyecto.
- Stack tecnológico.
- Requisitos previos.
- Estructura del repositorio.
- Configuración de variables de entorno mediante .env.example.
- Comandos para ejecutar backend y frontend.
- Endpoints de la API.
- Instrucciones para ejecutar los tests.
- Enlaces al repositorio y al despliegue cuando estén disponibles.

Documentar problemas específicos, como el DNS de Windows con mongodb+srv, únicamente si se presentan y comprobamos su solución.

Antes de implementar estos cambios, presentame un breve plan y esperá mi aprobación.
```

## 3. Despliegue en Vercel

### Análisis del despliegue

Pide inspeccionar el proyecto, evaluar la compatibilidad con Vercel y armar un plan de despliegue sin modificar nada.

```text
Objetivo: analizar y preparar el despliegue completo de Food Truck en Vercel.

Quiero realizar el deploy de mi aplicación MERN utilizando Vercel para publicar tanto el frontend como el backend, manteniendo MongoDB Atlas como base de datos.

El proyecto está terminado, funciona correctamente en local y está subido a GitHub.

Stack tecnológico:
- MongoDB Atlas y Mongoose.
- Node.js y Express para el backend.
- React para el frontend.
- Vercel como plataforma de despliegue.

1. INSPECCIÓN DEL PROYECTO

Revisá el repositorio completo y analizá:

Frontend:
- Estructura y herramienta de construcción (Vite, Create React App u otra).
- Scripts de instalación y compilación.
- Configuración de rutas de React.
- Cómo consume actualmente la API.
- Dónde está definida la URL del backend.
- Referencias a localhost que deban adaptarse.
- Variables de entorno necesarias para producción.

Backend:
- Estructura de Express y organización por capas.
- Punto de entrada de la aplicación.
- Configuración del servidor y puertos.
- Middleware y rutas.
- Conexión con MongoDB Atlas.
- Manejo de variables de entorno.
- Configuración de CORS.
- Uso de app.listen() y posibles incompatibilidades con el entorno serverless de Vercel.
- Compatibilidad de la conexión de Mongoose con funciones serverless.

2. COMPATIBILIDAD CON VERCEL

Determiná si el frontend y el backend pueden desplegarse en Vercel manteniendo la estructura actual del repositorio.

Prestá especial atención al backend:
- Verificá cómo debe adaptarse Express para funcionar como función serverless.
- Determiná si es necesario crear un archivo api/index.js u otra configuración.
- Revisá cómo deben configurarse las rutas de la API mediante vercel.json, si corresponde.
- Analizá cómo evitar conexiones innecesarias a MongoDB en cada solicitud.
- Comprobá cómo manejar correctamente las solicitudes y respuestas HTTP.

No des por hecho que la configuración actual es compatible. Fundamentá tus conclusiones.

3. CONFIGURACIÓN DE PRODUCCIÓN

Identificá las variables de entorno necesarias y separalas por proyecto:
- Frontend en Vercel.
- Backend en Vercel.

Indicá el nombre de cada variable, dónde se utiliza y qué valor deberá proporcionar el usuario, sin mostrar credenciales reales.

Revisá también:
- CORS para permitir solicitudes desde el dominio del frontend.
- Configuración de MongoDB Atlas y acceso de red.
- Manejo de errores en producción.
- Protección de credenciales y secretos.

4. PLAN DE DESPLIEGUE

Elaborá un procedimiento ordenado que incluya:
1. Preparación del backend.
2. Configuración del proyecto backend en Vercel.
3. Configuración de variables de entorno.
4. Despliegue del backend y verificación de sus endpoints.
5. Configuración de la URL pública de la API en el frontend.
6. Configuración del proyecto frontend en Vercel.
7. Despliegue del frontend.
8. Prueba integral de la aplicación en producción.

5. PRUEBAS FINALES

Proponé cómo verificar que funcionen correctamente:
- Health check de la API.
- Creación de pedidos.
- Consulta de pedidos.
- Consulta de pedidos pendientes.
- Avance de estados.
- Conexión con MongoDB Atlas.
- Comunicación entre frontend y backend.

RESTRICCIONES
- No modifiques archivos todavía.
- No instales dependencias.
- No cambies versiones de paquetes.
- No modifiques funcionalidades que ya funcionan.
- No elimines archivos ni cambies la estructura del proyecto.
- No realices commits, merges ni cambios en GitHub.
- No expongas credenciales ni secretos.
- No propongas adaptaciones innecesarias si existe una alternativa más sencilla.

FORMATO DE RESPUESTA
1. Diagnóstico actual del frontend.
2. Diagnóstico actual del backend.
3. Compatibilidad con Vercel.
4. Archivos que sería necesario crear o modificar.
5. Variables de entorno necesarias.
6. Plan de despliegue paso a paso.
7. Riesgos y posibles inconvenientes.

Explicame las decisiones técnicas para que pueda comprenderlas y defenderlas ante el docente.

IMPORTANTE: esta tarea es únicamente de análisis. No implementes nada. Esperá mi aprobación explícita del plan antes de realizar cualquier modificación.
```

### Decisiones del despliegue

Aprueba la arquitectura, define la base foodtruck_produccion y pide aclaraciones antes de implementar.

```text
Revisé el diagnóstico y estoy de acuerdo con la arquitectura propuesta para desplegar frontend y backend en Vercel.

Quiero mantener la estructura actual y realizar únicamente las adaptaciones necesarias.

Mis decisiones son las siguientes:
1. Apruebo crear backend/index.js como entrada serverless de Express.
2. Apruebo actualizar README.md y CLAUDE.md.
3. Utilizaremos Node.js 24.x para producción.
4. Utilizaremos una base de datos independiente llamada foodtruck_produccion, dentro del mismo cluster de Atlas.
5. No quiero instalar dependencias nuevas ni modificar funcionalidades existentes.

Necesito que aclares estos puntos antes de implementar:
- Cómo se cargarán los productos iniciales en la nueva base de producción. No quiero copiar pedidos de prueba.
- Cómo garantizamos que la API no atienda solicitudes antes de establecer correctamente la conexión con MongoDB.
- Si /api/health comprueba realmente la conexión a MongoDB o solamente que Express está funcionando.
- Cómo configurar MONGOMS_DISABLE_POSTINSTALL=1 para evitar la descarga innecesaria de MongoDB durante la instalación en Vercel.
- Qué permisos específicos necesita el usuario de Atlas para acceder a foodtruck_produccion.
- Verificá cuál es la rama que contiene la versión final del proyecto. No asumas que es master; comprobá el estado de Git antes de crear feature/deploy-vercel.

Condiciones de trabajo:
- No modifiques archivos todavía.
- No realices commits, merges ni pushes.
- No cambies la lógica de negocio.
- No expongas credenciales.
- Conservá todos los cambios existentes.

Presentame el plan actualizado con las aclaraciones y esperá mi aprobación explícita antes de comenzar.
```

### Aprobación del plan

Aprueba el plan corregido y pide verificar la rama base y cómo probar la entrada serverless sin credenciales.

```text
Apruebo el plan corregido e incluyo expresamente la adaptación del health check del punto 3.

Quiero que antes de comenzar confirmes lo siguiente:

1. Verificá que master contiene efectivamente la versión final integrada del proyecto. No crees la rama feature/deploy-vercel hasta comprobarlo. Si otra rama contiene la versión correcta, indicá cuál es y por qué.

2. Explicá cómo vas a probar backend/index.js sin utilizar .env, Atlas ni modificar bases de datos reales. Considerá que el archivo debe validar variables y establecer la conexión MongoDB. La prueba debe ser reproducible y no depender de credenciales locales.

Si ambas cuestiones están resueltas, podés comenzar con los cambios aprobados.

Condiciones que se mantienen:
- No modificar funcionalidades ajenas al despliegue.
- No instalar dependencias sin autorización.
- No modificar ni eliminar tests existentes para hacerlos pasar.
- Ejecutar los tests del backend y frontend y el linter.
- No realizar commits, merges ni pushes sin mi aprobación explícita individual.
- No modificar ni exponer secretos.
- Conservar todos los cambios existentes.

Presentá primero el estado de Git y el resultado de las verificaciones. Esperá mi aprobación antes de cualquier operación de Git que publique o integre cambios.
```

### Diagnóstico en producción

Pide diagnosticar por qué el backend desplegado no se conectaba a MongoDB Atlas.

```text
Tenemos nueva evidencia del despliegue en Vercel:

1. En Resources aparece únicamente index.js.
2. GET /api/health devuelve nuestro JSON indicando que no hay conexión con la base de datos.
3. GET /api/productos genera este error en Runtime Logs:

MongooseError: Operation `productos.find()` buffering timed out after 10000ms

Necesito que vuelvas a inspeccionar backend/index.js,
backend/src/config/db.js y backend/src/config/env.js.

Determiná concretamente:

- Si index.js se está ejecutando realmente.
- Si cargarConfig() y conectarDB() se ejecutan antes de exportar app.
- Si existe algún problema con los imports o la inicialización
  de la función serverless.
- Si el archivo index.js que está en el repositorio coincide
  con el commit desplegado e76dcc6.
- Qué causa explica que no aparezca el mensaje
  "Conectado a MongoDB Atlas".

No modifiques archivos ni ejecutes comandos que alteren el proyecto.

Necesito un diagnóstico basado en el código y una solución mínima.
```
