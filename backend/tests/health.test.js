import { api } from './utilidades.js';

describe('GET /api/health', () => {
  test('responde 200 con el estado del servidor', async () => {
    const respuesta = await api().get('/api/health');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ data: { estado: 'ok' } });
  });

  test('autoriza por CORS solo el origen configurado', async () => {
    const respuesta = await api().get('/api/health').set('Origin', 'http://localhost:5173');

    expect(respuesta.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });
});

describe('Rutas inexistentes', () => {
  test('responden 404 con el formato de error', async () => {
    const respuesta = await api().get('/api/no-existe');

    expect(respuesta.status).toBe(404);
    expect(respuesta.body).toEqual({ error: { mensaje: 'No existe la ruta GET /api/no-existe.' } });
  });
});
