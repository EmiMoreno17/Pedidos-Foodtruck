// Punto de entrada de la API en Vercel (función serverless).
// En desarrollo se sigue usando src/server.js (npm run dev / npm start).
//
// Vercel carga este módulo una vez por instancia y reutiliza la instancia para varias
// solicitudes, así que la conexión con MongoDB se abre una sola vez y se comparte.
// El "await" de nivel superior hace que la app se exporte recién cuando la conexión y los
// índices están listos: ninguna solicitud se atiende antes. Si la conexión falla, la carga
// del módulo falla y Vercel registra el error en sus logs.
//
// Vercel solo acepta como entrada de Express un archivo que importe "express" directamente
// (busca ese texto en index.js, src/app.js, src/server.js, entre otros, en ese orden).
// Sin esta línea elegiría src/app.js, que no abre la conexión con MongoDB.
// La comprueba tests/entradaVercel.deteccion.test.js.
import 'express';
import app from './src/app.js';
import { cargarConfig } from './src/config/env.js';
import { conectarDB } from './src/config/db.js';

const { mongodbUri } = cargarConfig();
await conectarDB(mongodbUri);

export default app;
