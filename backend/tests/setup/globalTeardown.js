// Se ejecuta una vez, al terminar todos los tests: detiene la instancia temporal de MongoDB
// y borra sus archivos.
export default async function globalTeardown() {
  await globalThis.__MONGO_TEMPORAL__?.stop();
}
