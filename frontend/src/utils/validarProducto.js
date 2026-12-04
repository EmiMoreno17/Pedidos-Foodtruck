// Validación de los datos de un producto, con las mismas reglas que el backend.
// Los errores usan las mismas claves de campo que devuelve la API (nombre, precio).

import { aEnteroPositivo, validarTexto } from './validaciones.js';

const MENSAJE_PRECIO = 'El precio debe ser un número entero mayor a cero.';

// Valida el precio ingresado en un campo. Devuelve { precio, error }:
// precio es el número listo para enviar (o null) y error el mensaje (o null).
export function validarPrecio(valor) {
  const precio = aEnteroPositivo(valor);
  return { precio, error: precio === null ? MENSAJE_PRECIO : null };
}

// Recibe los valores del formulario (textos) y devuelve:
// - errores: objeto { [campo]: mensaje }, vacío si todo es válido;
// - datos: { nombre, precio } listos para enviar a la API (nombre recortado y precio numérico).
export function validarProducto({ nombre, precio }) {
  const errores = {};
  const nombreValidado = validarTexto(nombre, 'nombre', 'El nombre del producto', errores);

  const resultadoPrecio = validarPrecio(precio);
  if (resultadoPrecio.error) {
    errores.precio = resultadoPrecio.error;
  }

  return {
    errores,
    datos: { nombre: nombreValidado, precio: resultadoPrecio.precio },
    valido: Object.keys(errores).length === 0,
  };
}
