import express from 'express';
import healthRoutes from './routes/healthRoutes.js';
import pedidoRoutes from './routes/pedidoRoutes.js';
import { notFound } from './middlewares/notFound.js';
import { errorHandler } from './middlewares/errorHandler.js';

// Arma la aplicación Express sin levantar el servidor,
// para poder probarla de forma aislada en la etapa de testing.
const app = express();

app.use(express.json());

app.use('/api/health', healthRoutes);
app.use('/api/pedidos', pedidoRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
