import { solicitar } from './api.js';

// Una función por endpoint de productos (catálogo) del backend.

// GET /productos: catálogo completo, en orden alfabético.
export function listarProductos() {
  return solicitar('/productos');
}

// POST /productos: registra un producto con su nombre y precio.
export function crearProducto({ nombre, precio }) {
  return solicitar('/productos', {
    metodo: 'POST',
    cuerpo: { nombre, precio },
  });
}

// PATCH /productos/:id: modifica solo el precio del producto.
export function actualizarPrecio(id, precio) {
  return solicitar(`/productos/${encodeURIComponent(id)}`, {
    metodo: 'PATCH',
    cuerpo: { precio },
  });
}
