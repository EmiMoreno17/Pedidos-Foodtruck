import { describe, expect, test } from 'vitest';
import { formatearFecha, formatearPrecio } from './formato.js';

describe('formato', () => {
  test('muestra los precios en pesos, con separador de miles y sin decimales', () => {
    // Intl usa un espacio que no corta línea entre el signo y el número.
    expect(formatearPrecio(14500)).toMatch(/^\$\s14\.500$/);
    expect(formatearPrecio(1500)).toMatch(/^\$\s1\.500$/);
  });

  test('muestra la fecha corta y la hora en formato de 24 horas', () => {
    // Se arma en la hora local, así el resultado no depende de la zona horaria.
    const fecha = new Date(2026, 11, 4, 23, 5).toISOString();

    expect(formatearFecha(fecha)).toBe('4/12/26, 23:05');
  });
});
