import { describe, expect, test, vi } from 'vitest';
import { ApiError, solicitar } from './api.js';

// Respuesta simulada de fetch.
function respuesta(status, cuerpo) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: cuerpo === undefined ? () => Promise.reject(new SyntaxError('sin JSON')) : () => Promise.resolve(cuerpo),
  };
}

function simularFetch(...respuestas) {
  const fetchSimulado = vi.fn();
  respuestas.forEach((r) => fetchSimulado.mockResolvedValueOnce(r));
  vi.stubGlobal('fetch', fetchSimulado);
  return fetchSimulado;
}

async function capturarError(promesa) {
  try {
    await promesa;
  } catch (error) {
    return error;
  }
  throw new Error('Se esperaba un error');
}

describe('solicitar', () => {
  test('hace un GET a la URL de la API y devuelve el contenido de "data"', async () => {
    const fetchSimulado = simularFetch(respuesta(200, { data: [{ id: 1 }] }));

    await expect(solicitar('/productos')).resolves.toEqual([{ id: 1 }]);
    expect(fetchSimulado).toHaveBeenCalledWith('http://api.test/api/productos', { method: 'GET', headers: {} });
  });

  test('envía el cuerpo como JSON', async () => {
    const fetchSimulado = simularFetch(respuesta(201, { data: { id: 1 } }));

    await solicitar('/productos', { metodo: 'POST', cuerpo: { nombre: 'Pancho', precio: 3000 } });

    expect(fetchSimulado).toHaveBeenCalledWith('http://api.test/api/productos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre: 'Pancho', precio: 3000 }),
    });
  });

  test('convierte un error del backend en ApiError con su mensaje, código y detalles', async () => {
    const detalles = [{ campo: 'nombre', mensaje: 'Ya existe un producto con ese nombre.' }];
    simularFetch(respuesta(409, { error: { mensaje: 'Ya existe un producto llamado "Pancho".', detalles } }));

    const error = await capturarError(solicitar('/productos', { metodo: 'POST', cuerpo: {} }));

    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe('Ya existe un producto llamado "Pancho".');
    expect(error.status).toBe(409);
    expect(error.detalles).toEqual(detalles);
  });

  test('informa el código HTTP si el error no trae JSON', async () => {
    simularFetch(respuesta(502));

    const error = await capturarError(solicitar('/productos'));

    expect(error.message).toBe('El servidor respondió con un error (HTTP 502).');
    expect(error.status).toBe(502);
  });

  test('informa claramente cuando no hay conexión con el servidor', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const error = await capturarError(solicitar('/productos'));

    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe('No se pudo conectar con el servidor. Verificá que el backend esté en funcionamiento.');
    expect(error.status).toBeNull();
  });

  test('rechaza una respuesta correcta sin "data"', async () => {
    simularFetch(respuesta(200, { otra: 1 }));

    const error = await capturarError(solicitar('/productos'));

    expect(error.message).toBe('La respuesta del servidor no tiene el formato esperado.');
  });

  test('avisa si falta configurar VITE_API_URL, sin hacer la solicitud', async () => {
    vi.stubEnv('VITE_API_URL', '');
    vi.resetModules();
    const fetchSimulado = simularFetch();
    const { solicitar: solicitarSinUrl } = await import('./api.js');

    const error = await capturarError(solicitarSinUrl('/productos'));

    expect(error.message).toBe('Falta configurar la variable de entorno VITE_API_URL en frontend/.env.');
    expect(fetchSimulado).not.toHaveBeenCalled();
  });
});
