import { describe, expect, test } from 'vitest';
import { aEnteroPositivo, LARGO_MAXIMO_TEXTO, validarTexto } from './validaciones.js';

describe('aEnteroPositivo', () => {
  test.each([
    ['1', 1],
    ['5000', 5000],
    [' 42 ', 42],
    [7, 7],
  ])('convierte %j en %j', (valor, esperado) => {
    expect(aEnteroPositivo(valor)).toBe(esperado);
  });

  test.each(['', '   ', '0', '-2', '1.5', '4,5', '1e3', 'abc', '99999999999999999', null, undefined])(
    'rechaza %j',
    (valor) => {
      expect(aEnteroPositivo(valor)).toBeNull();
    }
  );
});

describe('validarTexto', () => {
  test('devuelve el texto recortado y no agrega errores si es válido', () => {
    const errores = {};

    expect(validarTexto('  Juan Pérez  ', 'cliente', 'El cliente', errores)).toBe('Juan Pérez');
    expect(errores).toEqual({});
  });

  test('acepta exactamente el largo máximo', () => {
    const errores = {};

    validarTexto('N'.repeat(LARGO_MAXIMO_TEXTO), 'nombre', 'El nombre', errores);

    expect(errores).toEqual({});
  });

  test.each(['', '   ', null, undefined])('marca como obligatorio el valor %j', (valor) => {
    const errores = {};

    validarTexto(valor, 'cliente', 'El cliente', errores);

    expect(errores).toEqual({ cliente: 'El cliente es obligatorio.' });
  });

  test('rechaza un texto más largo que el máximo', () => {
    const errores = {};

    validarTexto('N'.repeat(LARGO_MAXIMO_TEXTO + 1), 'nombre', 'El nombre', errores);

    expect(errores).toEqual({ nombre: 'El nombre no puede superar los 50 caracteres.' });
  });
});
