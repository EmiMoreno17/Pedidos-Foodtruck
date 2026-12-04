import app from './app.js';
import { cargarConfig } from './config/env.js';
import { conectarDB } from './config/db.js';

// Primero conecta con la base de datos y recién después escucha solicitudes.
// Si algo falla, informa el motivo y detiene el proceso.
async function iniciar() {
  try {
    const { port, mongodbUri, corsOrigin } = cargarConfig();
    await conectarDB(mongodbUri);

    app.listen(port, (error) => {
      if (error) {
        console.error(`No se pudo escuchar en el puerto ${port}: ${error.message}`);
        process.exit(1);
      }
      console.log(`Servidor escuchando en el puerto ${port}`);
      console.log(`CORS habilitado para: ${corsOrigin}`);
    });
  } catch (error) {
    console.error(`No se pudo iniciar el servidor: ${error.message}`);
    process.exit(1);
  }
}

iniciar();
