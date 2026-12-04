import { solicitar } from './api.js';

// Una función por endpoint de pedidos del backend.

// GET /pedidos: todos los pedidos, del más nuevo al más antiguo.
export function listarPedidos() {
  return solicitar('/pedidos');
}

// GET /pedidos/pendientes: pedidos no entregados, del más antiguo al más nuevo.
export function listarPendientes() {
  return solicitar('/pedidos/pendientes');
}

// POST /pedidos: solo envía cliente e ítems. El total lo calcula el backend.
export function crearPedido({ cliente, items }) {
  return solicitar('/pedidos', {
    metodo: 'POST',
    cuerpo: {
      cliente,
      items: items.map(({ nombre, cantidad, precioUnitario }) => ({
        nombre,
        cantidad,
        precioUnitario,
      })),
    },
  });
}

// PATCH /pedidos/:id/estado: solicita pasar el pedido al estado indicado.
export function avanzarEstado(id, estado) {
  return solicitar(`/pedidos/${encodeURIComponent(id)}/estado`, {
    metodo: 'PATCH',
    cuerpo: { estado },
  });
}
