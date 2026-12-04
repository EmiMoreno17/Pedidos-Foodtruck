import mongoose from 'mongoose';
import { api, avanzarHasta, crearPedido, crearProducto } from './utilidades.js';

let producto;

beforeEach(async () => {
  producto = await crearProducto('Hamburguesa', 5000);
});

const nuevoPedido = (cliente) => crearPedido(cliente, [{ productoId: producto._id, cantidad: 1 }]);
const clientes = (respuesta) => respuesta.body.data.map((pedido) => pedido.cliente);

describe('GET /api/pedidos', () => {
  test('devuelve una lista vacía si no hay pedidos', async () => {
    const respuesta = await api().get('/api/pedidos');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ data: [] });
  });

  test('lista todos los pedidos, del más nuevo al más antiguo, incluidos los entregados', async () => {
    const ana = await nuevoPedido('Ana');
    await nuevoPedido('Beto');
    await nuevoPedido('Carla');
    await avanzarHasta(ana, 'entregado');

    const respuesta = await api().get('/api/pedidos');

    expect(respuesta.status).toBe(200);
    expect(clientes(respuesta)).toEqual(['Carla', 'Beto', 'Ana']);
    expect(respuesta.body.data[2].estado).toBe('entregado');
  });
});

describe('GET /api/pedidos/pendientes', () => {
  test('devuelve una lista vacía si no hay pedidos pendientes', async () => {
    const entregado = await nuevoPedido('Ana');
    await avanzarHasta(entregado, 'entregado');

    const respuesta = await api().get('/api/pedidos/pendientes');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ data: [] });
  });

  test('lista los pedidos no entregados, del más antiguo al más nuevo', async () => {
    const ana = await nuevoPedido('Ana');
    const beto = await nuevoPedido('Beto');
    const carla = await nuevoPedido('Carla');
    await nuevoPedido('Diego');
    await avanzarHasta(beto, 'entregado');
    await avanzarHasta(ana, 'listo');
    await avanzarHasta(carla, 'en_preparacion');

    const respuesta = await api().get('/api/pedidos/pendientes');

    expect(respuesta.status).toBe(200);
    expect(clientes(respuesta)).toEqual(['Ana', 'Carla', 'Diego']);
    expect(respuesta.body.data.map((pedido) => pedido.estado)).toEqual(['listo', 'en_preparacion', 'recibido']);
  });
});

describe('Pedidos registrados antes del catálogo (sin el campo producto)', () => {
  // Se insertan directamente en la base, como quedaron guardados antes de HU-08.
  async function insertarPedidoAnterior() {
    const fecha = new Date('2026-12-01T12:00:00Z');
    const { insertedId } = await mongoose.connection.collection('pedidos').insertOne({
      cliente: 'Cliente anterior',
      items: [
        { nombre: 'Lomito completo', cantidad: 1, precioUnitario: 3500 },
        { nombre: 'coca cola', cantidad: 1, precioUnitario: 2000 },
      ],
      total: 5500,
      estado: 'recibido',
      createdAt: fecha,
      updatedAt: fecha,
    });
    return insertedId.toString();
  }

  test('se siguen listando en los dos listados', async () => {
    const id = await insertarPedidoAnterior();

    const todos = await api().get('/api/pedidos');
    const pendientes = await api().get('/api/pedidos/pendientes');

    for (const respuesta of [todos, pendientes]) {
      expect(respuesta.status).toBe(200);
      const pedido = respuesta.body.data.find((p) => p._id === id);
      expect(pedido).toMatchObject({ cliente: 'Cliente anterior', total: 5500, estado: 'recibido' });
      expect(pedido.items[0]).not.toHaveProperty('producto');
    }
  });

  test('pueden avanzar de estado', async () => {
    const id = await insertarPedidoAnterior();

    const respuesta = await api().patch(`/api/pedidos/${id}/estado`).send({ estado: 'en_preparacion' });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.data).toMatchObject({ estado: 'en_preparacion', total: 5500 });
  });
});
