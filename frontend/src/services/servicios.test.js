import { beforeEach, describe, expect, test, vi } from 'vitest';
import { avanzarEstado, crearPedido, listarPedidos, listarPendientes } from './pedidosService.js';
import { actualizarPrecio, crearProducto, listarProductos } from './productosService.js';

// Comprueba el método, la ruta y el cuerpo que envía cada servicio.
let fetchSimulado;

beforeEach(() => {
  fetchSimulado = vi.fn().mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({ data: 'ok' }) });
  vi.stubGlobal('fetch', fetchSimulado);
});

function solicitudEnviada() {
  const [url, opciones] = fetchSimulado.mock.calls[0];
  return { url, metodo: opciones.method, cuerpo: opciones.body === undefined ? undefined : JSON.parse(opciones.body) };
}

describe('productosService', () => {
  test('listarProductos: GET /productos', async () => {
    await listarProductos();

    expect(solicitudEnviada()).toEqual({ url: 'http://api.test/api/productos', metodo: 'GET', cuerpo: undefined });
  });

  test('crearProducto: POST /productos con nombre y precio', async () => {
    await crearProducto({ nombre: 'Pancho', precio: 3000 });

    expect(solicitudEnviada()).toEqual({
      url: 'http://api.test/api/productos',
      metodo: 'POST',
      cuerpo: { nombre: 'Pancho', precio: 3000 },
    });
  });

  test('actualizarPrecio: PATCH /productos/:id solo con el precio', async () => {
    await actualizarPrecio('abc123', 4500);

    expect(solicitudEnviada()).toEqual({
      url: 'http://api.test/api/productos/abc123',
      metodo: 'PATCH',
      cuerpo: { precio: 4500 },
    });
  });
});

describe('pedidosService', () => {
  test('listarPedidos: GET /pedidos', async () => {
    await listarPedidos();

    expect(solicitudEnviada().url).toBe('http://api.test/api/pedidos');
  });

  test('listarPendientes: GET /pedidos/pendientes', async () => {
    await listarPendientes();

    expect(solicitudEnviada().url).toBe('http://api.test/api/pedidos/pendientes');
  });

  test('crearPedido: envía solo el cliente y, por ítem, el producto y la cantidad', async () => {
    await crearPedido({
      cliente: 'Ana',
      total: 1,
      items: [
        { id: 7, productoId: 'p1', cantidad: 2, nombre: 'Falso', precioUnitario: 1 },
        { productoId: 'p2', cantidad: 3 },
      ],
    });

    expect(solicitudEnviada()).toEqual({
      url: 'http://api.test/api/pedidos',
      metodo: 'POST',
      cuerpo: {
        cliente: 'Ana',
        items: [
          { productoId: 'p1', cantidad: 2 },
          { productoId: 'p2', cantidad: 3 },
        ],
      },
    });
  });

  test('avanzarEstado: PATCH /pedidos/:id/estado con el estado destino', async () => {
    await avanzarEstado('p1', 'listo');

    expect(solicitudEnviada()).toEqual({
      url: 'http://api.test/api/pedidos/p1/estado',
      metodo: 'PATCH',
      cuerpo: { estado: 'listo' },
    });
  });
});
