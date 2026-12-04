import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { ListaProductos } from './ListaProductos.jsx';
import { ApiError } from '../services/api.js';
import { actualizarPrecio } from '../services/productosService.js';
import { formatearPrecio } from '../utils/formato.js';

// Precio tal como lo lee Testing Library: normaliza el espacio especial (U+00A0) que usa Intl a un espacio común.
const precio = (valor) => formatearPrecio(valor).replace(/\u00a0/g, ' ');

vi.mock('../services/productosService.js');

const AREPA = { _id: 'a'.repeat(24), nombre: 'Arepa', precio: 3000 };
const ZAPALLO = { _id: 'b'.repeat(24), nombre: 'Zapallo', precio: 12500 };

function renderizar(props = {}) {
  const onRecargar = vi.fn();
  render(
    <ListaProductos productos={[AREPA, ZAPALLO]} cargando={false} error={null} onRecargar={onRecargar} {...props} />
  );
  return { usuario: userEvent.setup(), onRecargar };
}

const fila = (nombre) => screen.getByRole('row', { name: new RegExp(nombre) });

async function abrirEdicion(usuario, nombre = 'Arepa') {
  await usuario.click(screen.getByRole('button', { name: `Cambiar precio de ${nombre}` }));
  return screen.getByLabelText(`Nuevo precio de ${nombre}`);
}

describe('ListaProductos: estados', () => {
  test('muestra la carga inicial', () => {
    renderizar({ productos: null, cargando: true });

    expect(screen.getByText('Cargando productos…')).toBeInTheDocument();
  });

  test('avisa cuando no hay productos', () => {
    renderizar({ productos: [] });

    expect(screen.getByText('Todavía no hay productos en el catálogo.')).toBeInTheDocument();
  });

  test('muestra el error de comunicación con un botón para reintentar', async () => {
    const { usuario, onRecargar } = renderizar({ productos: null, error: new Error('No se pudo conectar con el servidor.') });

    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo conectar con el servidor.');
    await usuario.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRecargar).toHaveBeenCalledTimes(1);
  });

  test('muestra cada producto con su precio', () => {
    renderizar();

    expect(within(fila('Arepa')).getByText(precio(3000))).toBeInTheDocument();
    expect(within(fila('Zapallo')).getByText(precio(12500))).toBeInTheDocument();
  });

  test('conserva la tabla mientras se actualiza', () => {
    renderizar({ cargando: true });

    expect(screen.getByText('Actualizando…')).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
  });
});

describe('ListaProductos: cambiar el precio', () => {
  test('guarda el nuevo precio, informa el cambio y recarga el listado', async () => {
    actualizarPrecio.mockResolvedValue({ ...AREPA, precio: 3500 });
    const { usuario, onRecargar } = renderizar();

    const campo = await abrirEdicion(usuario);
    expect(campo).toHaveValue(3000);
    await usuario.clear(campo);
    await usuario.type(campo, '3500');
    await usuario.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(actualizarPrecio).toHaveBeenCalledWith(AREPA._id, 3500);
    expect(await screen.findByRole('status')).toHaveTextContent(
      `Precio de «Arepa» actualizado a ${precio(3500)}.`
    );
    expect(screen.queryByLabelText('Nuevo precio de Arepa')).not.toBeInTheDocument();
    expect(onRecargar).toHaveBeenCalledTimes(1);
  });

  test('guarda con la tecla Enter', async () => {
    actualizarPrecio.mockResolvedValue({ ...AREPA, precio: 4000 });
    const { usuario } = renderizar();

    const campo = await abrirEdicion(usuario);
    await usuario.clear(campo);
    await usuario.type(campo, '4000{Enter}');

    expect(actualizarPrecio).toHaveBeenCalledWith(AREPA._id, 4000);
  });

  test.each([
    ['la tecla Escape', (usuario) => usuario.keyboard('{Escape}')],
    ['el botón Cancelar', (usuario) => usuario.click(screen.getByRole('button', { name: 'Cancelar' }))],
  ])('cancela la edición con %s sin enviar nada', async (_, cancelar) => {
    const { usuario } = renderizar();

    const campo = await abrirEdicion(usuario);
    await usuario.clear(campo);
    await usuario.type(campo, '9999');
    await cancelar(usuario);

    expect(actualizarPrecio).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('Nuevo precio de Arepa')).not.toBeInTheDocument();
    expect(within(fila('Arepa')).getByText(precio(3000))).toBeInTheDocument();
  });

  test('valida el precio antes de enviarlo', async () => {
    const { usuario } = renderizar();

    const campo = await abrirEdicion(usuario);
    await usuario.clear(campo);
    await usuario.type(campo, '0');
    await usuario.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(campo).toHaveAccessibleDescription('El precio debe ser un número entero mayor a cero.');
    expect(actualizarPrecio).not.toHaveBeenCalled();
  });

  test('muestra en la fila el error del backend y mantiene la edición abierta', async () => {
    actualizarPrecio.mockRejectedValue(new ApiError('No existe un producto con ese id.', { status: 404 }));
    const { usuario, onRecargar } = renderizar();

    await abrirEdicion(usuario);
    await usuario.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await within(fila('Arepa')).findByRole('alert')).toHaveTextContent('No existe un producto con ese id.');
    expect(screen.getByLabelText('Nuevo precio de Arepa')).toBeInTheDocument();
    expect(onRecargar).not.toHaveBeenCalled();
  });

  test('si el backend rechaza el precio (400), muestra el detalle del campo', async () => {
    actualizarPrecio.mockRejectedValue(
      new ApiError('Los datos del producto no son válidos.', {
        status: 400,
        detalles: [{ campo: 'precio', mensaje: 'El precio debe ser un número entero mayor a cero.' }],
      })
    );
    const { usuario } = renderizar();

    await abrirEdicion(usuario);
    await usuario.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await within(fila('Arepa')).findByRole('alert')).toHaveTextContent(
      'El precio debe ser un número entero mayor a cero.'
    );
  });
});
