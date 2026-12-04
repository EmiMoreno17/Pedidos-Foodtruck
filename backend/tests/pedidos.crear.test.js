import { api, camposConError, crearProducto, ID_INEXISTENTE } from './utilidades.js';

let hamburguesa;
let gaseosa;

beforeEach(async () => {
  hamburguesa = await crearProducto('Hamburguesa', 5000);
  gaseosa = await crearProducto('Gaseosa', 1500);
});

const crear = (cuerpo) => api().post('/api/pedidos').send(cuerpo);
const cantidadDePedidos = async () => (await api().get('/api/pedidos')).body.data.length;

describe('POST /api/pedidos: precios del catálogo', () => {
  test('crea el pedido con el nombre y el precio del catálogo y calcula el total (201)', async () => {
    const respuesta = await crear({
      cliente: '  Juan Pérez  ',
      items: [
        { productoId: hamburguesa._id, cantidad: 2 },
        { productoId: gaseosa._id, cantidad: 3 },
      ],
    });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.data).toMatchObject({
      cliente: 'Juan Pérez',
      items: [
        { producto: hamburguesa._id, nombre: 'Hamburguesa', cantidad: 2, precioUnitario: 5000 },
        { producto: gaseosa._id, nombre: 'Gaseosa', cantidad: 3, precioUnitario: 1500 },
      ],
      total: 14500,
      estado: 'recibido',
    });
    expect(respuesta.body.data.createdAt).toEqual(expect.any(String));
  });

  test('ignora el nombre, el precio, el total y el estado enviados por el cliente', async () => {
    const respuesta = await crear({
      cliente: 'Juan Pérez',
      total: 999999,
      estado: 'entregado',
      items: [
        { productoId: hamburguesa._id, cantidad: 1, nombre: 'Falso', precioUnitario: 1, producto: gaseosa._id },
      ],
    });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.data).toMatchObject({
      items: [{ producto: hamburguesa._id, nombre: 'Hamburguesa', cantidad: 1, precioUnitario: 5000 }],
      total: 5000,
      estado: 'recibido',
    });
  });

  test('permite el mismo producto en más de un ítem', async () => {
    const respuesta = await crear({
      cliente: 'Juan Pérez',
      items: [
        { productoId: hamburguesa._id, cantidad: 1 },
        { productoId: hamburguesa._id, cantidad: 4 },
      ],
    });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.data.items).toHaveLength(2);
    expect(respuesta.body.data.total).toBe(25000);
  });

  test('acepta el id del producto escrito en mayúsculas', async () => {
    const respuesta = await crear({
      cliente: 'Juan Pérez',
      items: [{ productoId: hamburguesa._id.toUpperCase(), cantidad: 1 }],
    });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.data.items[0].producto).toBe(hamburguesa._id);
  });

  test('un cambio de precio posterior no modifica el pedido ya registrado', async () => {
    const anterior = await crear({ cliente: 'Ana', items: [{ productoId: hamburguesa._id, cantidad: 2 }] });

    await api().patch(`/api/productos/${hamburguesa._id}`).send({ precio: 7000 });
    const nuevo = await crear({ cliente: 'Luis', items: [{ productoId: hamburguesa._id, cantidad: 2 }] });

    const pedidos = (await api().get('/api/pedidos')).body.data;
    const guardado = pedidos.find((p) => p._id === anterior.body.data._id);
    expect(guardado.items[0].precioUnitario).toBe(5000);
    expect(guardado.total).toBe(10000);
    expect(nuevo.body.data.items[0].precioUnitario).toBe(7000);
    expect(nuevo.body.data.total).toBe(14000);
  });
});

describe('POST /api/pedidos: productos inexistentes o inválidos', () => {
  test('rechaza un producto que no existe, indicando el ítem (400)', async () => {
    const respuesta = await crear({ cliente: 'Ana', items: [{ productoId: ID_INEXISTENTE, cantidad: 1 }] });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error).toEqual({
      mensaje: 'Los datos del pedido no son válidos.',
      detalles: [{ campo: 'items[0].productoId', mensaje: 'No existe un producto con ese id.' }],
    });
  });

  test('indica solo los ítems cuyos productos no existen', async () => {
    const respuesta = await crear({
      cliente: 'Ana',
      items: [
        { productoId: hamburguesa._id, cantidad: 1 },
        { productoId: ID_INEXISTENTE, cantidad: 1 },
        { productoId: gaseosa._id, cantidad: 1 },
        { productoId: 'ffffffffffffffffffffffff', cantidad: 1 },
      ],
    });

    expect(respuesta.status).toBe(400);
    expect(camposConError(respuesta)).toEqual(['items[1].productoId', 'items[3].productoId']);
  });

  test.each([
    ['con formato inválido', 'abc'],
    ['numérico', 123],
    ['faltante', undefined],
  ])('rechaza un id de producto %s (400)', async (_, productoId) => {
    const respuesta = await crear({ cliente: 'Ana', items: [{ productoId, cantidad: 1 }] });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.detalles).toEqual([
      {
        campo: 'items[0].productoId',
        mensaje: 'El producto es obligatorio y su id debe tener 24 caracteres hexadecimales.',
      },
    ]);
  });

  test('rechaza el formato anterior al catálogo (nombre y precio sin productoId)', async () => {
    const respuesta = await crear({
      cliente: 'Ana',
      items: [{ nombre: 'Pancho', cantidad: 1, precioUnitario: 3000 }],
    });

    expect(respuesta.status).toBe(400);
    expect(camposConError(respuesta)).toEqual(['items[0].productoId']);
  });
});

describe('POST /api/pedidos: validaciones', () => {
  const itemValido = () => ({ productoId: hamburguesa._id, cantidad: 1 });

  test('acepta un cliente de exactamente 50 caracteres', async () => {
    const respuesta = await crear({ cliente: 'C'.repeat(50), items: [itemValido()] });

    expect(respuesta.status).toBe(201);
  });

  test.each([
    ['faltante', undefined],
    ['vacío', ''],
    ['de solo espacios', '   '],
    ['de 51 caracteres', 'C'.repeat(51)],
    ['que no es texto', 123],
  ])('rechaza un cliente %s (400)', async (_, cliente) => {
    const respuesta = await crear({ cliente, items: [itemValido()] });

    expect(respuesta.status).toBe(400);
    expect(camposConError(respuesta)).toEqual(['cliente']);
  });

  test.each([
    ['faltante', undefined],
    ['vacía', []],
    ['que no es una lista', 'hamburguesa'],
  ])('rechaza una lista de ítems %s (400)', async (_, items) => {
    const respuesta = await crear({ cliente: 'Ana', items });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.detalles).toEqual([
      { campo: 'items', mensaje: 'El pedido debe tener al menos un ítem.' },
    ]);
  });

  test('rechaza un ítem que no es un objeto (400)', async () => {
    const respuesta = await crear({ cliente: 'Ana', items: [hamburguesa._id] });

    expect(respuesta.status).toBe(400);
    expect(camposConError(respuesta)).toEqual(['items[0]']);
  });

  test.each([
    ['0', 0],
    ['negativa', -1],
    ['decimal', 1.5],
    ['escrita como texto', '2'],
    ['faltante', undefined],
  ])('rechaza una cantidad %s (400)', async (_, cantidad) => {
    const respuesta = await crear({ cliente: 'Ana', items: [{ productoId: hamburguesa._id, cantidad }] });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.detalles).toEqual([
      { campo: 'items[0].cantidad', mensaje: 'La cantidad debe ser un número entero mayor a cero.' },
    ]);
  });

  test('informa todos los errores juntos', async () => {
    const respuesta = await crear({
      cliente: '',
      items: [
        { productoId: 'abc', cantidad: 1 },
        { productoId: hamburguesa._id, cantidad: 0 },
      ],
    });

    expect(respuesta.status).toBe(400);
    expect(camposConError(respuesta)).toEqual(['cliente', 'items[0].productoId', 'items[1].cantidad']);
  });

  test('rechaza un cuerpo que no es un objeto (400)', async () => {
    const respuesta = await crear([{ cliente: 'Ana' }]);

    expect(respuesta.status).toBe(400);
    expect(camposConError(respuesta)).toEqual(['body']);
  });

  test('rechaza un total que supera el máximo representable (400)', async () => {
    const respuesta = await crear({ cliente: 'Ana', items: [{ productoId: hamburguesa._id, cantidad: 2 ** 52 }] });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.detalles).toEqual([
      { campo: 'items', mensaje: 'El total del pedido supera el máximo permitido.' },
    ]);
  });

  test('no guarda ningún pedido cuando los datos son inválidos', async () => {
    await crear({ cliente: '', items: [itemValido()] });
    await crear({ cliente: 'Ana', items: [{ productoId: ID_INEXISTENTE, cantidad: 1 }] });

    expect(await cantidadDePedidos()).toBe(0);
  });
});
