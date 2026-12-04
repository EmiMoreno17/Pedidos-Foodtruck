// Validación del formulario de pedido, con las mismas reglas que el backend.
// Los errores usan las mismas claves de campo que devuelve la API
// (cliente, items, items[0].cantidad, ...) para mostrarlos en el mismo lugar.

import { aEnteroPositivo, validarTexto } from './validaciones.js';

// Subtotal de una fila del formulario, o null si la cantidad o el precio no son válidos.
export function subtotalItem(item) {
  const cantidad = aEnteroPositivo(item.cantidad);
  const precioUnitario = aEnteroPositivo(item.precioUnitario);
  return cantidad === null || precioUnitario === null ? null : cantidad * precioUnitario;
}

// Vista previa del total: suma solo las filas válidas. El total real lo calcula el backend.
export function totalEstimado(items) {
  return items.reduce((suma, item) => suma + (subtotalItem(item) ?? 0), 0);
}

// Recibe los valores del formulario (textos) y devuelve:
// - errores: objeto { [campo]: mensaje }, vacío si todo es válido;
// - datos: { cliente, items } listos para enviar a la API (textos recortados y números).
export function validarPedido({ cliente, items }) {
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
    const nombre = validarTexto(item.nombre, `${base}.nombre`, 'El nombre del ítem', errores);

    const cantidad = aEnteroPositivo(item.cantidad);
    if (cantidad === null) {
      errores[`${base}.cantidad`] = 'La cantidad debe ser un número entero mayor a cero.';
    }

    const precioUnitario = aEnteroPositivo(item.precioUnitario);
    if (precioUnitario === null) {
      errores[`${base}.precioUnitario`] = 'El precio unitario debe ser un número entero mayor a cero.';
    }

    datos.items.push({ nombre, cantidad, precioUnitario });
  });

  if (Object.keys(errores).length === 0 && !Number.isSafeInteger(totalEstimado(items))) {
    errores.items = 'El total del pedido supera el máximo permitido.';
  }

  return { errores, datos, valido: Object.keys(errores).length === 0 };
}
