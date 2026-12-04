// Estados del pedido en el orden en que avanzan (mismos valores que guarda el backend).
export const ESTADOS = ['recibido', 'en_preparacion', 'listo', 'entregado'];

// Texto legible de cada estado. Esta conversión existe solo en el frontend.
export const ETIQUETAS_ESTADO = {
  recibido: 'Recibido',
  en_preparacion: 'En preparación',
  listo: 'Listo',
  entregado: 'Entregado',
};

export function etiquetaEstado(estado) {
  return ETIQUETAS_ESTADO[estado] ?? estado;
}

// Estado siguiente, o null si el pedido ya fue entregado.
// Se usa solo para mostrar el texto del botón: la transición la valida el backend.
export function estadoSiguiente(estado) {
  const indice = ESTADOS.indexOf(estado);
  if (indice === -1 || indice === ESTADOS.length - 1) {
    return null;
  }
  return ESTADOS[indice + 1];
}
