// Formatos para mostrar valores en pantalla (Argentina).

const formatoPrecio = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const formatoFecha = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'short',
  timeStyle: 'short',
  hourCycle: 'h23',
});

// 14500 → "$ 14.500"
export function formatearPrecio(valor) {
  return formatoPrecio.format(valor);
}

// "2026-12-04T21:20:00.000Z" → "4/12/26, 18:20" (en la zona horaria del navegador)
export function formatearFecha(fechaIso) {
  return formatoFecha.format(new Date(fechaIso));
}
