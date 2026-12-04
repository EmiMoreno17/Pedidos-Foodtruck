// Lee y valida las variables de entorno necesarias para iniciar el servidor.
// Se ejecuta desde server.js (no al importar) para poder informar el error con claridad.
export function cargarConfig() {
  const { PORT = '3000', MONGODB_URI, CORS_ORIGIN } = process.env;

  if (!MONGODB_URI) {
    throw new Error(
      'Falta la variable de entorno MONGODB_URI. ' +
        'Copiá backend/.env.example como backend/.env y completá la cadena de conexión de MongoDB Atlas.'
    );
  }

  if (!CORS_ORIGIN) {
    throw new Error(
      'Falta la variable de entorno CORS_ORIGIN con la dirección del frontend ' +
        '(por ejemplo, http://localhost:5173). Agregala en backend/.env.'
    );
  }

  const port = Number(PORT);
  if (!Number.isInteger(port) || port <= 0) {
    throw new Error(`La variable de entorno PORT debe ser un número entero positivo (valor recibido: "${PORT}").`);
  }

  return { port, mongodbUri: MONGODB_URI, corsOrigin: CORS_ORIGIN };
}
