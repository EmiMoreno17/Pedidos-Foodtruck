import { describe, expect, test } from 'vitest';
import { validarPrecio, validarProducto } from './validarProducto.js';

const MENSAJE_PRECIO = 'El precio debe ser un número entero mayor a cero.';

describe('validarProducto', () => {
  test('devuelve los datos listos para enviar: nombre recortado y precio numérico', () => {
    expect(validarProducto({ nombre: '  Pancho  ', precio: ' 3000 ' })).toEqual({
      errores: {},
      datos: { nombre: 'Pancho', precio: 3000 },
      valido: true,
    });
  });

  test.each([
    ['vacío', '', 'El nombre del producto es obligatorio.'],
    ['de solo espacios', '   ', 'El nombre del producto es obligatorio.'],
    ['de 51 caracteres', 'N'.repeat(51), 'El nombre del producto no puede superar los 50 caracteres.'],
  ])('rechaza un nombre %s', (_, nombre, mensaje) => {
    const resultado = validarProducto({ nombre, precio: '100' });

    expect(resultado.valido).toBe(false);
    expect(resultado.errores).toEqual({ nombre: mensaje });
  });

  test.each(['', '0', '-5', '99.5', '1e3', 'abc'])('rechaza el precio %j', (precio) => {
    const resultado = validarProducto({ nombre: 'Pancho', precio });

    expect(resultado.valido).toBe(false);
    expect(resultado.errores).toEqual({ precio: MENSAJE_PRECIO });
  });

  test('informa los dos errores juntos', () => {
    expect(Object.keys(validarProducto({ nombre: '', precio: '0' }).errores)).toEqual(['nombre', 'precio']);
  });
});

describe('validarPrecio', () => {
  test('acepta un entero positivo', () => {
    expect(validarPrecio('4500')).toEqual({ precio: 4500, error: null });
  });

  test('rechaza un precio con coma decimal', () => {
    expect(validarPrecio('4,5')).toEqual({ precio: null, error: MENSAJE_PRECIO });
  });
});
