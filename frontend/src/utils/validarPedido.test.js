import { describe, expect, test } from 'vitest';
import { indexarProductos, subtotalItem, totalEstimado, validarPedido } from './validarPedido.js';

const HAMBURGUESA = { _id: 'a'.repeat(24), nombre: 'Hamburguesa', precio: 5000 };
const GASEOSA = { _id: 'b'.repeat(24), nombre: 'Gaseosa', precio: 1500 };
const catalogo = indexarProductos([HAMBURGUESA, GASEOSA]);

describe('indexarProductos', () => {
  test('arma un Map por id y acepta un catálogo todavía no cargado', () => {
    expect(catalogo.get(HAMBURGUESA._id)).toBe(HAMBURGUESA);
    expect(indexarProductos(null).size).toBe(0);
  });
});

describe('subtotalItem y totalEstimado', () => {
  test('calculan con el precio del catálogo', () => {
    expect(subtotalItem({ productoId: HAMBURGUESA._id, cantidad: '2' }, catalogo)).toBe(10000);
    expect(
      totalEstimado(
        [
          { productoId: HAMBURGUESA._id, cantidad: '2' },
          { productoId: GASEOSA._id, cantidad: '3' },
        ],
        catalogo
      )
    ).toBe(14500);
  });

  test('una fila sin producto o con cantidad inválida no suma', () => {
    expect(subtotalItem({ productoId: '', cantidad: '2' }, catalogo)).toBeNull();
    expect(subtotalItem({ productoId: HAMBURGUESA._id, cantidad: '0' }, catalogo)).toBeNull();
    expect(
      totalEstimado(
        [
          { productoId: HAMBURGUESA._id, cantidad: '1' },
          { productoId: '', cantidad: '5' },
        ],
        catalogo
      )
    ).toBe(5000);
  });
});

describe('validarPedido', () => {
  test('devuelve solo cliente, productoId y cantidad, listos para enviar', () => {
    const resultado = validarPedido(
      {
        cliente: '  Ana  ',
        items: [
          { id: 1, productoId: HAMBURGUESA._id, cantidad: '2' },
          { id: 2, productoId: GASEOSA._id, cantidad: '3' },
        ],
      },
      catalogo
    );

    expect(resultado).toEqual({
      errores: {},
      datos: {
        cliente: 'Ana',
        items: [
          { productoId: HAMBURGUESA._id, cantidad: 2 },
          { productoId: GASEOSA._id, cantidad: 3 },
        ],
      },
      valido: true,
    });
  });

  test('acepta el mismo producto en dos filas', () => {
    const items = [
      { productoId: HAMBURGUESA._id, cantidad: '1' },
      { productoId: HAMBURGUESA._id, cantidad: '4' },
    ];

    expect(validarPedido({ cliente: 'Ana', items }, catalogo).valido).toBe(true);
  });

  test.each([
    ['sin producto elegido', { productoId: '', cantidad: '1' }, { 'items[0].productoId': 'Elegí un producto.' }],
    [
      'con un producto que no está en el catálogo',
      { productoId: 'c'.repeat(24), cantidad: '1' },
      { 'items[0].productoId': 'El producto elegido no está en el catálogo.' },
    ],
    [
      'con cantidad 0',
      { productoId: HAMBURGUESA._id, cantidad: '0' },
      { 'items[0].cantidad': 'La cantidad debe ser un número entero mayor a cero.' },
    ],
    [
      'con cantidad decimal',
      { productoId: HAMBURGUESA._id, cantidad: '1.5' },
      { 'items[0].cantidad': 'La cantidad debe ser un número entero mayor a cero.' },
    ],
  ])('rechaza un ítem %s', (_, item, errores) => {
    expect(validarPedido({ cliente: 'Ana', items: [item] }, catalogo).errores).toEqual(errores);
  });

  test.each([
    ['vacío', '', 'El cliente es obligatorio.'],
    ['de 51 caracteres', 'C'.repeat(51), 'El cliente no puede superar los 50 caracteres.'],
  ])('rechaza un cliente %s', (_, cliente, mensaje) => {
    const items = [{ productoId: HAMBURGUESA._id, cantidad: '1' }];

    expect(validarPedido({ cliente, items }, catalogo).errores).toEqual({ cliente: mensaje });
  });

  test('rechaza un pedido sin ítems', () => {
    expect(validarPedido({ cliente: 'Ana', items: [] }, catalogo).errores).toEqual({
      items: 'El pedido debe tener al menos un ítem.',
    });
  });

  test('rechaza un total que supera el máximo representable', () => {
    const items = [{ productoId: HAMBURGUESA._id, cantidad: String(2 ** 52) }];

    expect(validarPedido({ cliente: 'Ana', items }, catalogo).errores).toEqual({
      items: 'El total del pedido supera el máximo permitido.',
    });
  });
});
