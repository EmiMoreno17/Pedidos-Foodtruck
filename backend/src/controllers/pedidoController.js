import { crearPedido } from '../services/pedidoService.js';

// POST /api/pedidos
// Express 5 envía al manejador de errores cualquier error lanzado por una función async.
export async function crear(req, res) {
  const pedido = await crearPedido(req.body);
  res.status(201).json({ data: pedido });
}
