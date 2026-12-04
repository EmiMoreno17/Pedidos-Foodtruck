import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import App from './App.jsx';
import { crearPedido, listarPedidos, listarPendientes } from './services/pedidosService.js';
import { listarProductos } from './services/productosService.js';

vi.mock('./services/pedidosService.js');
vi.mock('./services/productosService.js');

const HAMBURGUESA = { _id: 'a'.repeat(24), nombre: 'Hamburguesa', precio: 5000 };

beforeEach(() => {
  listarProductos.mockResolvedValue([HAMBURGUESA]);
  listarPendientes.mockResolvedValue([]);
  listarPedidos.mockResolvedValue([]);
});

async function renderizarApp() {
  render(<App />);
  // Espera a que terminen las consultas iniciales.
  await screen.findByRole('option', { name: /Hamburguesa/ });
  await waitFor(() => expect(screen.queryByText('Cargando pedidos…')).not.toBeInTheDocument());
  return userEvent.setup();
}

describe('App', () => {
  test('muestra las cuatro secciones de la página', async () => {
    await renderizarApp();

    for (const titulo of ['Productos', 'Nuevo pedido', 'Pedidos pendientes', 'Todos los pedidos']) {
      expect(screen.getByRole('heading', { level: 2, name: titulo })).toBeInTheDocument();
    }
    expect(screen.getByText('No hay pedidos pendientes.')).toBeInTheDocument();
    expect(screen.getByText('Todavía no hay pedidos registrados.')).toBeInTheDocument();
  });

  test('al registrar un pedido se recargan los dos listados de pedidos', async () => {
    crearPedido.mockResolvedValue({ _id: 'p1', cliente: 'Ana', total: 5000 });
    const usuario = await renderizarApp();
    expect(listarPendientes).toHaveBeenCalledTimes(1);
    expect(listarPedidos).toHaveBeenCalledTimes(1);

    await usuario.type(screen.getByLabelText('Cliente (nombre y apellido)'), 'Ana');
    await usuario.selectOptions(screen.getByLabelText('Producto'), HAMBURGUESA._id);
    await usuario.click(screen.getByRole('button', { name: 'Registrar pedido' }));

    await waitFor(() => expect(listarPendientes).toHaveBeenCalledTimes(2));
    expect(listarPedidos).toHaveBeenCalledTimes(2);
  });

  test('el botón "Actualizar" recarga los dos listados de pedidos', async () => {
    const usuario = await renderizarApp();

    await usuario.click(screen.getAllByRole('button', { name: 'Actualizar' })[0]);

    await waitFor(() => expect(listarPendientes).toHaveBeenCalledTimes(2));
    expect(listarPedidos).toHaveBeenCalledTimes(2);
    expect(listarProductos).toHaveBeenCalledTimes(1);
  });
});
