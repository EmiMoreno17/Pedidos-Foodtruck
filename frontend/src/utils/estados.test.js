import { describe, expect, test } from 'vitest';
import { ESTADOS, estadoSiguiente, etiquetaEstado } from './estados.js';

describe('estados del pedido', () => {
  test('respetan el orden del backend', () => {
    expect(ESTADOS).toEqual(['recibido', 'en_preparacion', 'listo', 'entregado']);
  });

  test.each([
    ['recibido', 'Recibido'],
    ['en_preparacion', 'En preparación'],
    ['listo', 'Listo'],
    ['entregado', 'Entregado'],
  ])('muestra "%s" como "%s"', (estado, etiqueta) => {
    expect(etiquetaEstado(estado)).toBe(etiqueta);
  });

  test.each([
    ['recibido', 'en_preparacion'],
    ['en_preparacion', 'listo'],
    ['listo', 'entregado'],
    ['entregado', null],
    ['desconocido', null],
  ])('el estado siguiente de "%s" es %j', (estado, siguiente) => {
    expect(estadoSiguiente(estado)).toBe(siguiente);
  });
});
