import express from 'express';
import cors from 'cors';
import healthRoutes from './routes/healthRoutes.js';
import pedidoRoutes from './routes/pedidoRoutes.js';
import productoRoutes from './routes/productoRoutes.js';
import { notFound } from './middlewares/notFound.js';
import { errorHandler } from './middlewares/errorHandler.js';

// Arma la aplicación Express sin levantar el servidor,
// para poder probarla de forma aislada en la etapa de testing.
const app = express();

// Permite que el frontend (otro origen, por ejemplo http://localhost:5173) consuma la API.
// Solo se habilita el origen indicado en CORS_ORIGIN; si no está definido, no se habilita ninguno.
app.use(cors({ origin: process.env.CORS_ORIGIN ?? false }));
app.use(express.json());

app.use('/api/health', healthRoutes);
app.use('/api/pedidos', pedidoRoutes);
app.use('/api/productos', productoRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
