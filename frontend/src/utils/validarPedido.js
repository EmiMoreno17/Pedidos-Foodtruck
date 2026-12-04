// Validación del formulario de pedido, con las mismas reglas que el backend.
// Los errores usan las mismas claves de campo que devuelve la API
// (cliente, items, items[0].productoId, items[0].cantidad, ...) para mostrarlos en el mismo lugar.
//
// Los precios salen del catálogo: productosPorId es un Map { id → producto }
// creado con indexarProductos. Solo sirven para la vista previa: el total real lo calcula el backend.

import { aEnteroPositivo, validarTexto } from './validaciones.js';

// Arma el Map { id → producto } a partir de la lista del catálogo.
export function indexarProductos(productos) {
  return new Map((productos ?? []).map((producto) => [producto._id, producto]));
}

// Subtotal de una fila del formulario, o null si no hay producto elegido o la cantidad no es válida.
export function subtotalItem(item, productosPorId) {
  const producto = productosPorId.get(item.productoId);
  const cantidad = aEnteroPositivo(item.cantidad);
  return !producto || cantidad === null ? null : cantidad * producto.precio;
}

// Vista previa del total: suma solo las filas válidas.
export function totalEstimado(items, productosPorId) {
  return items.reduce((suma, item) => suma + (subtotalItem(item, productosPorId) ?? 0), 0);
}

// Recibe los valores del formulario y devuelve:
// - errores: objeto { [campo]: mensaje }, vacío si todo es válido;
// - datos: { cliente, items: [{ productoId, cantidad }] } listos para enviar a la API.
export function validarPedido({ cliente, items }, productosPorId) {
  const errores = {};

  const datos = {
    cliente: validarTexto(cliente, 'cliente', 'El cliente', errores),
    items: [],
  };

  if (items.length === 0) {
    errores.items = 'El pedido debe tener al menos un ítem.';
  }

  items.forEach((item, indice) => {
    const base = `items[${indice}]`;

    if (!item.productoId) {
      errores[`${base}.productoId`] = 'Elegí un producto.';
    } else if (!productosPorId.has(item.productoId)) {
      errores[`${base}.productoId`] = 'El producto elegido no está en el catálogo.';
    }

    const cantidad = aEnteroPositivo(item.cantidad);
    if (cantidad === null) {
      errores[`${base}.cantidad`] = 'La cantidad debe ser un número entero mayor a cero.';
    }

    datos.items.push({ productoId: item.productoId, cantidad });
  });

  if (Object.keys(errores).length === 0 && !Number.isSafeInteger(totalEstimado(items, productosPorId))) {
    errores.items = 'El total del pedido supera el máximo permitido.';
  }

  return { errores, datos, valido: Object.keys(errores).length === 0 };
}
