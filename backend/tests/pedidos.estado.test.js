import { api, avanzarHasta, camposConError, crearPedido, crearProducto, ID_INEXISTENTE } from './utilidades.js';

let pedido;

beforeEach(async () => {
  const producto = await crearProducto('Hamburguesa', 5000);
  pedido = await crearPedido('Ana', [{ productoId: producto._id, cantidad: 1 }]);
});

const avanzar = (id, cuerpo) => api().patch(`/api/pedidos/${id}/estado`).send(cuerpo);
const estadoGuardado = async (id) =>
  (await api().get('/api/pedidos')).body.data.find((p) => p._id === id).estado;

describe('PATCH /api/pedidos/:id/estado: avance válido', () => {
  test('avanza por toda la secuencia recibido → en_preparacion → listo → entregado', async () => {
    for (const estado of ['en_preparacion', 'listo', 'entregado']) {
      const respuesta = await avanzar(pedido._id, { estado });

      expect(respuesta.status).toBe(200);
      expect(respuesta.body.data).toMatchObject({ _id: pedido._id, estado, total: 5000 });
      expect(await estadoGuardado(pedido._id)).toBe(estado);
    }
  });
});

describe('PATCH /api/pedidos/:id/estado: transiciones inválidas (409)', () => {
  test('no permite saltear estados', async () => {
    const respuesta = await avanzar(pedido._id, { estado: 'listo' });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body.error).toEqual({
      mensaje: 'No se pueden saltear estados: el pedido está en "recibido" y solo puede pasar a "en_preparacion".',
      detalles: { estadoActual: 'recibido', estadoSolicitado: 'listo', estadoSiguiente: 'en_preparacion' },
    });
    expect(await estadoGuardado(pedido._id)).toBe('recibido');
  });

  test('no permite retroceder', async () => {
    await avanzarHasta(pedido, 'listo');

    const respuesta = await avanzar(pedido._id, { estado: 'en_preparacion' });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body.error.mensaje).toBe(
      'No se puede retroceder de estado: el pedido está en "listo" y solo puede pasar a "entregado".'
    );
    expect(respuesta.body.error.detalles).toEqual({
      estadoActual: 'listo',
      estadoSolicitado: 'en_preparacion',
      estadoSiguiente: 'entregado',
    });
    expect(await estadoGuardado(pedido._id)).toBe('listo');
  });

  test('no permite solicitar el mismo estado en el que ya está', async () => {
    const respuesta = await avanzar(pedido._id, { estado: 'recibido' });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body.error.mensaje).toBe(
      'El pedido ya está en el estado "recibido". Solo puede pasar a "en_preparacion".'
    );
  });

  test('no permite avanzar un pedido ya entregado', async () => {
    await avanzarHasta(pedido, 'entregado');

    const respuesta = await avanzar(pedido._id, { estado: 'entregado' });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body.error).toEqual({
      mensaje: 'El pedido ya fue entregado y no puede avanzar.',
      detalles: { estadoActual: 'entregado', estadoSolicitado: 'entregado', estadoSiguiente: null },
    });
  });
});

describe('PATCH /api/pedidos/:id/estado: datos inválidos y pedido inexistente', () => {
  test.each([
    ['sin estado', {}],
    ['con un estado inexistente', { estado: 'cancelado' }],
    ['con un estado que no es texto', { estado: 1 }],
    ['con un cuerpo que no es un objeto', ['listo']],
  ])('rechaza una solicitud %s (400)', async (_, cuerpo) => {
    const respuesta = await avanzar(pedido._id, cuerpo);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.mensaje).toBe('El estado solicitado no es válido.');
    expect(camposConError(respuesta)).toEqual(['estado']);
    expect(await estadoGuardado(pedido._id)).toBe('recibido');
  });

  test('rechaza un id con formato inválido (400)', async () => {
    const respuesta = await avanzar('abc', { estado: 'en_preparacion' });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.mensaje).toBe('El id del pedido no es válido.');
    expect(camposConError(respuesta)).toEqual(['id']);
  });

  test('responde 404 si el pedido no existe', async () => {
    const respuesta = await avanzar(ID_INEXISTENTE, { estado: 'en_preparacion' });

    expect(respuesta.status).toBe(404);
    expect(respuesta.body).toEqual({ error: { mensaje: 'No existe un pedido con ese id.' } });
  });
});

describe('PATCH /api/pedidos/:id/estado: solicitudes simultáneas', () => {
  test('dos avances a la vez: uno se aplica, el otro se rechaza y no se saltea ningún estado', async () => {
    // Se repite varias veces porque el orden en que llegan las solicitudes puede variar.
    for (const [actual, siguiente] of [
      ['recibido', 'en_preparacion'],
      ['en_preparacion', 'listo'],
      ['listo', 'entregado'],
    ]) {
      expect(await estadoGuardado(pedido._id)).toBe(actual);

      const respuestas = await Promise.all([
        avanzar(pedido._id, { estado: siguiente }),
        avanzar(pedido._id, { estado: siguiente }),
      ]);

      expect(respuestas.map((r) => r.status).sort()).toEqual([200, 409]);
      expect(await estadoGuardado(pedido._id)).toBe(siguiente);
    }
  });
});
