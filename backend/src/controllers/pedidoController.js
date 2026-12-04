import { avanzarEstado, crearPedido, listarPedidos } from '../services/pedidoService.js';

// Express 5 envía al manejador de errores cualquier error lanzado por una función async.

// POST /api/pedidos
export async function crear(req, res) {
  const pedido = await crearPedido(req.body);
  res.status(201).json({ data: pedido });
}

// GET /api/pedidos
export async function listar(req, res) {
  const pedidos = await listarPedidos();
  res.status(200).json({ data: pedidos });
}

// PATCH /api/pedidos/:id/estado
export async function cambiarEstado(req, res) {
  const pedido = await avanzarEstado(req.params.id, req.body);
  res.status(200).json({ data: pedido });
}
