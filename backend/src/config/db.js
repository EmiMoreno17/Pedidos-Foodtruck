import mongoose from 'mongoose';

// Conecta con MongoDB Atlas. Si la conexión falla, la promesa se rechaza
// y server.js detiene el inicio del servidor.
export async function conectarDB(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log(`Conectado a MongoDB Atlas (base de datos: ${mongoose.connection.name})`);
}
