import * as productoService from '../services/productoService.js';

// Express 5 envía al manejador de errores cualquier error lanzado por una función async.

// POST /api/productos
export async function crear(req, res) {
  const producto = await productoService.crearProducto(req.body);
  res.status(201).json({ data: producto });
}

// GET /api/productos
export async function listar(req, res) {
  const productos = await productoService.listarProductos();
  res.status(200).json({ data: productos });
}

// PATCH /api/productos/:id
export async function cambiarPrecio(req, res) {
  const producto = await productoService.actualizarPrecio(req.params.id, req.body);
  res.status(200).json({ data: producto });
}
