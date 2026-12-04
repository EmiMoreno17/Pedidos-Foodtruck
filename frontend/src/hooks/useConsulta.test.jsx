import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { useConsulta } from './useConsulta.js';

// Promesa que se resuelve o rechaza desde el test, para controlar cuándo llega la respuesta.
function promesaControlada() {
  let resolver;
  let rechazar;
  const promesa = new Promise((res, rej) => {
    resolver = res;
    rechazar = rej;
  });
  return { promesa, resolver, rechazar };
}

describe('useConsulta', () => {
  test('indica la carga y luego entrega los datos', async () => {
    const consulta = vi.fn().mockResolvedValue(['a', 'b']);

    const { result } = renderHook(() => useConsulta(consulta));

    expect(result.current).toMatchObject({ datos: null, cargando: true, error: null });
    await waitFor(() => expect(result.current.cargando).toBe(false));
    expect(result.current.datos).toEqual(['a', 'b']);
  });

  test('entrega el error si la consulta falla', async () => {
    const consulta = vi.fn().mockRejectedValue(new Error('Sin conexión'));

    const { result } = renderHook(() => useConsulta(consulta));

    await waitFor(() => expect(result.current.cargando).toBe(false));
    expect(result.current.error.message).toBe('Sin conexión');
    expect(result.current.datos).toBeNull();
  });

  test('recargar vuelve a consultar y conserva los datos anteriores mientras tanto', async () => {
    const segunda = promesaControlada();
    const consulta = vi.fn().mockResolvedValueOnce(['viejo']).mockReturnValueOnce(segunda.promesa);
    const { result } = renderHook(() => useConsulta(consulta));
    await waitFor(() => expect(result.current.datos).toEqual(['viejo']));

    act(() => result.current.recargar());

    expect(result.current).toMatchObject({ datos: ['viejo'], cargando: true });
    await act(() => segunda.resolver(['nuevo']));
    expect(result.current).toMatchObject({ datos: ['nuevo'], cargando: false });
    expect(consulta).toHaveBeenCalledTimes(2);
  });

  test('vuelve a consultar cuando cambia la clave externa', async () => {
    const consulta = vi.fn().mockResolvedValue([]);
    const { result, rerender } = renderHook(({ clave }) => useConsulta(consulta, clave), {
      initialProps: { clave: 0 },
    });
    await waitFor(() => expect(result.current.cargando).toBe(false));

    rerender({ clave: 1 });

    await waitFor(() => expect(consulta).toHaveBeenCalledTimes(2));
  });

  test('descarta la respuesta de una consulta vieja que llega tarde', async () => {
    const vieja = promesaControlada();
    const nueva = promesaControlada();
    const consulta = vi.fn().mockReturnValueOnce(vieja.promesa).mockReturnValueOnce(nueva.promesa);
    const { result, rerender } = renderHook(({ clave }) => useConsulta(consulta, clave), {
      initialProps: { clave: 0 },
    });

    rerender({ clave: 1 });
    await act(() => nueva.resolver(['nuevo']));
    await act(() => vieja.resolver(['viejo']));

    expect(result.current).toMatchObject({ datos: ['nuevo'], cargando: false });
  });
});
