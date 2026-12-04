import mongoose from 'mongoose';

// Conecta con MongoDB Atlas. Si la conexión falla, la promesa se rechaza
// y server.js detiene el inicio del servidor.
export async function conectarDB(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log(`Conectado a MongoDB Atlas (base de datos: ${mongoose.connection.name})`);

  // Espera a que existan los índices de los modelos (por ejemplo, el nombre único de
  // los productos) antes de atender solicitudes. Si un índice no se puede crear, falla el inicio.
  await Promise.all(Object.values(mongoose.models).map((modelo) => modelo.init()));
}
