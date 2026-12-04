import mongoose from 'mongoose';
import { verificarUriDePrueba } from './aislamiento.js';

// Se ejecuta antes de cada archivo de test.

// La cadena de Atlas nunca se usa en los tests: npm test no carga backend/.env y, por si
// la variable llegara desde el sistema, se borra antes de cargar la aplicación.
delete process.env.MONGODB_URI;

// Origen autorizado por CORS en app.js (se lee al cargar la aplicación).
process.env.CORS_ORIGIN = 'http://localhost:5173';

beforeAll(async () => {
  // Solo se acepta la dirección de la instancia temporal creada en globalSetup.
  // Si falta o no es local, se lanza un error y no se busca otra base.
  const uri = verificarUriDePrueba(process.env.MONGODB_URI_MEMORIA);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });

  // Espera los índices de los modelos (por ejemplo, el nombre único de los productos).
  await Promise.all(Object.values(mongoose.models).map((modelo) => modelo.init()));
});

// Cada test empieza con la base vacía. Se borran los documentos y se conservan los índices.
beforeEach(async () => {
  const colecciones = Object.values(mongoose.connection.collections);
  await Promise.all(colecciones.map((coleccion) => coleccion.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
});
