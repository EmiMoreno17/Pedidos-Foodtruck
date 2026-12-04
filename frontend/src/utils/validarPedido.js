// Validación del formulario de pedido, con las mismas reglas que el backend.
// Los errores usan las mismas claves de campo que devuelve la API
// (cliente, items, items[0].cantidad, ...) para mostrarlos en el mismo lugar.

export const LARGO_MAXIMO_TEXTO = 50;

const SOLO_DIGITOS = /^\d+$/;

// Convierte el valor de un campo numérico en un entero mayor a cero, o null si no lo es.
// Solo acepta dígitos: rechaza decimales ("1.5"), negativos ("-2") y notación científica ("1e3").
export function aEnteroPositivo(valor) {
  const texto = String(valor ?? '').trim();
  if (!SOLO_DIGITOS.test(texto)) {
    return null;
  }
  const numero = Number(texto);
  return Number.isSafeInteger(numero) && numero > 0 ? numero : null;
}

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

function validarTexto(valor, campo, etiqueta, errores) {
  const texto = String(valor ?? '').trim();
  if (texto === '') {
    errores[campo] = `${etiqueta} es obligatorio.`;
  } else if (texto.length > LARGO_MAXIMO_TEXTO) {
    errores[campo] = `${etiqueta} no puede superar los ${LARGO_MAXIMO_TEXTO} caracteres.`;
  }
  return texto;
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
