import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { ListaPedidos } from './ListaPedidos.jsx';
import { ApiError } from '../services/api.js';
import { avanzarEstado } from '../services/pedidosService.js';
import { formatearFecha, formatearPrecio } from '../utils/formato.js';

// Precio tal como lo lee Testing Library: normaliza el espacio especial (U+00A0) que usa Intl a un espacio común.
const precio = (valor) => formatearPrecio(valor).replace(/\u00a0/g, ' ');

vi.mock('../services/pedidosService.js');

const PEDIDO = {
  _id: 'p1',
  cliente: 'Ana',
  items: [
    { nombre: 'Hamburguesa', cantidad: 2, precioUnitario: 5000 },
    { nombre: 'Gaseosa', cantidad: 1, precioUnitario: 1500 },
  ],
  total: 11500,
  estado: 'recibido',
  createdAt: new Date(2026, 11, 4, 19, 48).toISOString(),
};

function renderizar(props = {}) {
  const onRecargar = vi.fn();
  render(
    <ListaPedidos
      pedidos={[PEDIDO]}
      cargando={false}
      error={null}
      onRecargar={onRecargar}
      textoVacio="No hay pedidos pendientes."
      permitirAvance
      {...props}
    />
  );
  return { usuario: userEvent.setup(), onRecargar };
}

const tarjeta = () => screen.getByRole('article');
const botonAvanzar = () => screen.getByRole('button', { name: /^Pasar a/ });

describe('ListaPedidos: estados', () => {
  test('muestra la carga inicial', () => {
    renderizar({ pedidos: null, cargando: true });

    expect(screen.getByText('Cargando pedidos…')).toBeInTheDocument();
  });

  test('avisa cuando no hay pedidos', () => {
    renderizar({ pedidos: [] });

    expect(screen.getByText('No hay pedidos pendientes.')).toBeInTheDocument();
  });

  test('muestra el error de comunicación con un botón para reintentar', async () => {
    const { usuario, onRecargar } = renderizar({ pedidos: null, error: new Error('No se pudo conectar con el servidor.') });

    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo conectar con el servidor.');
    await usuario.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRecargar).toHaveBeenCalledTimes(1);
  });

  test('conserva los pedidos mientras se actualiza', () => {
    renderizar({ cargando: true });

    expect(screen.getByText('Actualizando…')).toBeInTheDocument();
    expect(tarjeta()).toBeInTheDocument();
  });
});

describe('TarjetaPedido: datos del pedido', () => {
  test('muestra el cliente, el estado legible, la fecha, los ítems y el total', () => {
    renderizar();

    const datos = within(tarjeta());
    expect(datos.getByRole('heading', { name: 'Ana' })).toBeInTheDocument();
    expect(datos.getByText('Recibido')).toBeInTheDocument();
    expect(datos.getByText(formatearFecha(PEDIDO.createdAt))).toBeInTheDocument();
    const items = datos.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent(`2 × Hamburguesa${precio(5000)} c/u${precio(10000)}`);
    expect(items[1]).toHaveTextContent(`1 × Gaseosa${precio(1500)} c/u${precio(1500)}`);
    expect(datos.getByText(/Total:/)).toHaveTextContent(precio(11500));
  });

  test.each([
    ['recibido', 'Pasar a «En preparación»'],
    ['en_preparacion', 'Pasar a «Listo»'],
    ['listo', 'Pasar a «Entregado»'],
  ])('un pedido "%s" ofrece "%s"', (estado, texto) => {
    renderizar({ pedidos: [{ ...PEDIDO, estado }] });

    expect(botonAvanzar()).toHaveTextContent(texto);
  });

  test('un pedido entregado no tiene botón para avanzar', () => {
    renderizar({ pedidos: [{ ...PEDIDO, estado: 'entregado' }] });

    expect(screen.queryByRole('button', { name: /^Pasar a/ })).not.toBeInTheDocument();
  });

  test('sin permitirAvance (sección "Todos los pedidos") no hay botón para avanzar', () => {
    renderizar({ permitirAvance: false });

    expect(screen.queryByRole('button', { name: /^Pasar a/ })).not.toBeInTheDocument();
  });
});

describe('TarjetaPedido: avanzar el estado', () => {
  test('solicita el estado siguiente, informa el cambio y recarga las listas', async () => {
    avanzarEstado.mockResolvedValue({ ...PEDIDO, estado: 'en_preparacion' });
    const { usuario, onRecargar } = renderizar();

    await usuario.click(botonAvanzar());

    expect(avanzarEstado).toHaveBeenCalledWith('p1', 'en_preparacion');
    expect(await screen.findByRole('status')).toHaveTextContent('El pedido de Ana pasó a «En preparación».');
    expect(onRecargar).toHaveBeenCalledTimes(1);
  });

  test('si el backend rechaza el avance (409), muestra el motivo y recarga para ver el estado real', async () => {
    avanzarEstado.mockRejectedValue(
      new ApiError('El estado del pedido fue modificado por otra solicitud. Volvé a consultarlo.', { status: 409 })
    );
    const { usuario, onRecargar } = renderizar();

    await usuario.click(botonAvanzar());

    expect(await within(tarjeta()).findByRole('alert')).toHaveTextContent(
      'El estado del pedido fue modificado por otra solicitud.'
    );
    expect(onRecargar).toHaveBeenCalledTimes(1);
  });

  test('si no hay conexión, muestra el mensaje sin recargar', async () => {
    avanzarEstado.mockRejectedValue(
      new ApiError('No se pudo conectar con el servidor. Verificá que el backend esté en funcionamiento.')
    );
    const { usuario, onRecargar } = renderizar();

    await usuario.click(botonAvanzar());

    expect(await within(tarjeta()).findByRole('alert')).toHaveTextContent('No se pudo conectar con el servidor.');
    expect(onRecargar).not.toHaveBeenCalled();
  });

  test('un doble clic avanza una sola vez', async () => {
    let resolver;
    avanzarEstado.mockReturnValue(new Promise((res) => (resolver = res)));
    const { usuario } = renderizar();

    await usuario.dblClick(botonAvanzar());

    expect(avanzarEstado).toHaveBeenCalledTimes(1);
    // Mientras se envía, el botón muestra "Actualizando…" y queda desactivado.
    expect(screen.getByRole('button', { name: 'Actualizando…' })).toBeDisabled();
    resolver({ ...PEDIDO, estado: 'en_preparacion' });
    expect(await screen.findByRole('status')).toBeInTheDocument();
  });
});
