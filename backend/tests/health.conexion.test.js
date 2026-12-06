import mongoose from 'mongoose';
import { api } from './utilidades.js';

// /api/health también informa si hay conexión con MongoDB.
describe('GET /api/health y la conexión con MongoDB', () => {
  test('con la base conectada responde 200', async () => {
    expect(mongoose.connection.readyState).toBe(mongoose.ConnectionStates.connected);

    const respuesta = await api().get('/api/health');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ data: { estado: 'ok' } });
  });

  // Va último porque deja la base desconectada (afterAll de tests/setup/baseDeDatos.js
  // vuelve a llamar a disconnect, que no falla si ya está desconectada).
  test('sin conexión con la base responde 503 con el formato de error', async () => {
    await mongoose.disconnect();

    const respuesta = await api().get('/api/health');

    expect(respuesta.status).toBe(503);
    expect(respuesta.body).toEqual({
      error: { mensaje: 'El servidor funciona, pero no hay conexión con la base de datos.' },
    });
  });
});
