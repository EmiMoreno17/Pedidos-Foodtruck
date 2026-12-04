// Validaciones compartidas por los services.

export const LARGO_MAXIMO_TEXTO = 50;

export const esObjeto = (valor) => typeof valor === 'object' && valor !== null && !Array.isArray(valor);

// Entero mayor a cero. No acepta números escritos como texto (por ejemplo, "2").
export const esEnteroPositivo = (valor) => Number.isSafeInteger(valor) && valor > 0;

// Formato de los ids de MongoDB: 24 caracteres hexadecimales.
export const esIdValido = (id) => typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id);

// Texto obligatorio de hasta LARGO_MAXIMO_TEXTO caracteres (sin contar espacios al inicio y al final).
// Si no es válido, agrega el error a la lista recibida.
export function validarTexto(valor, campo, etiqueta, errores) {
  if (typeof valor !== 'string' || valor.trim() === '') {
    errores.push({ campo, mensaje: `${etiqueta} es obligatorio y debe ser un texto.` });
  } else if (valor.trim().length > LARGO_MAXIMO_TEXTO) {
    errores.push({ campo, mensaje: `${etiqueta} no puede superar los ${LARGO_MAXIMO_TEXTO} caracteres.` });
  }
}
