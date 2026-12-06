import mongoose from 'mongoose';
import request from 'supertest';
import appDeSrc from '../src/app.js';
import { NOMBRE_BASE_TEST, verificarUriDePrueba } from './setup/aislamiento.js';

// Prueba de index.js, la entrada de la API en Vercel. Usa solo la instancia temporal de
// MongoDB: no lee backend/.env ni se conecta a Atlas.
let app;

beforeAll(async () => {
  // tests/setup/baseDeDatos.js ya conectó Mongoose: se desconecta para comprobar que
  // la conexión la abre index.js.
  await mongoose.disconnect();
  expect(mongoose.connection.readyState).toBe(mongoose.ConnectionStates.disconnected);

  // index.js toma la dirección de MONGODB_URI, igual que en Vercel. Solo se acepta la
  // instancia temporal local (verificarUriDePrueba rechaza Atlas y cualquier otra base).
  process.env.MONGODB_URI = verificarUriDePrueba(process.env.MONGODB_URI_MEMORIA);

  ({ default: app } = await import('../index.js'));
});

afterAll(() => {
  delete process.env.MONGODB_URI;
});

describe('index.js (entrada en Vercel)', () => {
  test('exporta la app recién cuando la conexión con MongoDB está abierta', () => {
    expect(mongoose.connection.readyState).toBe(mongoose.ConnectionStates.connected);
    expect(mongoose.connection.name).toBe(NOMBRE_BASE_TEST);
    expect(mongoose.connection.host).toBe('127.0.0.1');
  });

  test('exporta la misma aplicación Express de src/app.js', () => {
    expect(app).toBe(appDeSrc);
  });

  test('atiende las solicitudes con la conexión abierta', async () => {
    const salud = await request(app).get('/api/health');
    expect(salud.status).toBe(200);
    expect(salud.body).toEqual({ data: { estado: 'ok' } });

    const catalogo = await request(app).get('/api/productos');
    expect(catalogo.status).toBe(200);
    expect(catalogo.body).toEqual({ data: [] });
  });

  test('el índice de nombre único funciona (los índices se crearon al conectar)', async () => {
    const alta = await request(app).post('/api/productos').send({ nombre: 'Pancho', precio: 3000 });
    expect(alta.status).toBe(201);

    const repetido = await request(app).post('/api/productos').send({ nombre: 'PANCHO', precio: 100 });
    expect(repetido.status).toBe(409);
  });
});
