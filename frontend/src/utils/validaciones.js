// Validaciones compartidas por los formularios, con las mismas reglas que el backend.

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

// Valida un texto obligatorio de hasta LARGO_MAXIMO_TEXTO caracteres.
// Si no es válido, agrega el mensaje en errores[campo]. Devuelve el texto recortado.
export function validarTexto(valor, campo, etiqueta, errores) {
  const texto = String(valor ?? '').trim();
  if (texto === '') {
    errores[campo] = `${etiqueta} es obligatorio.`;
  } else if (texto.length > LARGO_MAXIMO_TEXTO) {
    errores[campo] = `${etiqueta} no puede superar los ${LARGO_MAXIMO_TEXTO} caracteres.`;
  }
  return texto;
}
