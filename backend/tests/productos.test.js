import { api, camposConError, crearProducto, ID_INEXISTENTE } from './utilidades.js';

describe('POST /api/productos', () => {
  test('registra un producto válido (201)', async () => {
    const respuesta = await api().post('/api/productos').send({ nombre: 'Hamburguesa', precio: 5000 });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.data).toMatchObject({ nombre: 'Hamburguesa', precio: 5000 });
    expect(respuesta.body.data._id).toEqual(expect.any(String));
    expect(respuesta.body.data.createdAt).toEqual(expect.any(String));
  });

  test('recorta los espacios del nombre e ignora los campos que no corresponden', async () => {
    const respuesta = await api()
      .post('/api/productos')
      .send({ nombre: '  Pancho  ', precio: 3000, _id: ID_INEXISTENTE, extra: 'x' });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.data.nombre).toBe('Pancho');
    expect(respuesta.body.data._id).not.toBe(ID_INEXISTENTE);
    expect(respuesta.body.data).not.toHaveProperty('extra');
  });

  test('acepta un nombre de exactamente 50 caracteres', async () => {
    const respuesta = await api().post('/api/productos').send({ nombre: 'N'.repeat(50), precio: 100 });

    expect(respuesta.status).toBe(201);
  });

  test.each([
    ['sin nombre', { precio: 100 }],
    ['con nombre vacío', { nombre: '', precio: 100 }],
    ['con nombre de solo espacios', { nombre: '   ', precio: 100 }],
    ['con nombre de 51 caracteres', { nombre: 'N'.repeat(51), precio: 100 }],
    ['con nombre que no es texto', { nombre: 123, precio: 100 }],
  ])('rechaza un producto %s (400)', async (_, cuerpo) => {
    const respuesta = await api().post('/api/productos').send(cuerpo);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.mensaje).toBe('Los datos del producto no son válidos.');
    expect(camposConError(respuesta)).toEqual(['nombre']);
  });

  test.each([
    ['sin precio', { nombre: 'Pancho' }],
    ['con precio 0', { nombre: 'Pancho', precio: 0 }],
    ['con precio negativo', { nombre: 'Pancho', precio: -100 }],
    ['con precio decimal', { nombre: 'Pancho', precio: 99.5 }],
    ['con precio escrito como texto', { nombre: 'Pancho', precio: '5000' }],
  ])('rechaza un producto %s (400)', async (_, cuerpo) => {
    const respuesta = await api().post('/api/productos').send(cuerpo);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.detalles).toEqual([
      { campo: 'precio', mensaje: 'El precio debe ser un número entero mayor a cero.' },
    ]);
  });

  test('informa todos los campos inválidos juntos', async () => {
    const respuesta = await api().post('/api/productos').send({ nombre: '', precio: 0 });

    expect(respuesta.status).toBe(400);
    expect(camposConError(respuesta)).toEqual(['nombre', 'precio']);
  });

  test('rechaza un cuerpo que no es un objeto (400)', async () => {
    const respuesta = await api().post('/api/productos').send([{ nombre: 'Pancho', precio: 1 }]);

    expect(respuesta.status).toBe(400);
    expect(camposConError(respuesta)).toEqual(['body']);
  });

  test('rechaza un JSON mal formado (400)', async () => {
    const respuesta = await api()
      .post('/api/productos')
      .set('Content-Type', 'application/json')
      .send('{ "nombre": ');

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.mensaje).toBe('El cuerpo de la solicitud no es un JSON válido.');
  });

  test.each(['Hamburguesa', 'hamburguesa', 'HAMBURGUESA', 'Hamburguésa', '  hámburguesa '])(
    'rechaza el nombre repetido "%s" sin distinguir mayúsculas ni acentos (409)',
    async (nombre) => {
      await crearProducto('Hamburguesa', 5000);

      const respuesta = await api().post('/api/productos').send({ nombre, precio: 1 });

      expect(respuesta.status).toBe(409);
      expect(respuesta.body.error.mensaje).toBe(`Ya existe un producto llamado "${nombre.trim()}".`);
      expect(respuesta.body.error.detalles).toEqual([
        {
          campo: 'nombre',
          mensaje: 'Ya existe un producto con ese nombre (sin distinguir mayúsculas ni acentos).',
        },
      ]);
    }
  );

  test('registra un solo producto si llegan altas simultáneas con el mismo nombre', async () => {
    const respuestas = await Promise.all(
      [1, 2, 3].map(() => api().post('/api/productos').send({ nombre: 'Lomito', precio: 7000 }))
    );

    expect(respuestas.map((r) => r.status).sort()).toEqual([201, 409, 409]);
    const lista = await api().get('/api/productos');
    expect(lista.body.data).toHaveLength(1);
  });
});

describe('GET /api/productos', () => {
  test('devuelve una lista vacía si no hay productos', async () => {
    const respuesta = await api().get('/api/productos');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ data: [] });
  });

  test('ordena alfabéticamente sin distinguir mayúsculas ni acentos', async () => {
    for (const nombre of ['Zapallo', 'árbol', 'banana', 'Ñoquis', 'Empanada']) {
      await crearProducto(nombre, 1000);
    }

    const respuesta = await api().get('/api/productos');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.data.map((p) => p.nombre)).toEqual(['árbol', 'banana', 'Empanada', 'Ñoquis', 'Zapallo']);
  });
});

describe('PATCH /api/productos/:id', () => {
  test('modifica el precio (200)', async () => {
    const producto = await crearProducto('Hamburguesa', 5000);

    const respuesta = await api().patch(`/api/productos/${producto._id}`).send({ precio: 6000 });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.data).toMatchObject({ _id: producto._id, nombre: 'Hamburguesa', precio: 6000 });
    const lista = await api().get('/api/productos');
    expect(lista.body.data[0].precio).toBe(6000);
  });

  test('ignora cualquier dato que no sea el precio', async () => {
    const producto = await crearProducto('Hamburguesa', 5000);

    const respuesta = await api()
      .patch(`/api/productos/${producto._id}`)
      .send({ precio: 6000, nombre: 'Otro nombre', _id: ID_INEXISTENTE });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.data).toMatchObject({ _id: producto._id, nombre: 'Hamburguesa', precio: 6000 });
  });

  test.each([
    ['precio 0', { precio: 0 }],
    ['precio decimal', { precio: 99.5 }],
    ['precio escrito como texto', { precio: '7000' }],
    ['cuerpo sin precio', { nombre: 'x' }],
    ['cuerpo que no es un objeto', [7000]],
  ])('rechaza %s (400) y no cambia el precio', async (_, cuerpo) => {
    const producto = await crearProducto('Hamburguesa', 5000);

    const respuesta = await api().patch(`/api/productos/${producto._id}`).send(cuerpo);

    expect(respuesta.status).toBe(400);
    expect(camposConError(respuesta)).toEqual(['precio']);
    const lista = await api().get('/api/productos');
    expect(lista.body.data[0].precio).toBe(5000);
  });

  test('rechaza un id con formato inválido (400)', async () => {
    const respuesta = await api().patch('/api/productos/abc').send({ precio: 100 });

    expect(respuesta.status).toBe(400);
    expect(camposConError(respuesta)).toEqual(['id']);
  });

  test('responde 404 si el producto no existe', async () => {
    const respuesta = await api().patch(`/api/productos/${ID_INEXISTENTE}`).send({ precio: 100 });

    expect(respuesta.status).toBe(404);
    expect(respuesta.body).toEqual({ error: { mensaje: 'No existe un producto con ese id.' } });
  });
});
