import { MongoMemoryServer } from 'mongodb-memory-server';
import { NOMBRE_BASE_TEST } from './aislamiento.js';

// Se ejecuta una vez, antes de todos los tests: inicia una instancia temporal de MongoDB
// en esta computadora (127.0.0.1) y deja su dirección en MONGODB_URI_MEMORIA.
// Si la instancia no puede iniciarse, el error detiene Jest y no se ejecuta ningún test:
// no se intenta usar ninguna otra base de datos.
export default async function globalSetup() {
  const instancia = await MongoMemoryServer.create({ instance: { ip: '127.0.0.1' } });

  // globalTeardown la usa para detener la instancia.
  globalThis.__MONGO_TEMPORAL__ = instancia;
  process.env.MONGODB_URI_MEMORIA = instancia.getUri(NOMBRE_BASE_TEST);
}
