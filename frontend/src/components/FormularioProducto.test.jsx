import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { FormularioProducto } from './FormularioProducto.jsx';
import { ApiError } from '../services/api.js';
import { crearProducto } from '../services/productosService.js';
import { formatearPrecio } from '../utils/formato.js';

// Precio tal como lo lee Testing Library: normaliza el espacio especial (U+00A0) que usa Intl a un espacio común.
const precio = (valor) => formatearPrecio(valor).replace(/\u00a0/g, ' ');

vi.mock('../services/productosService.js');

function renderizar() {
  const onProductoCreado = vi.fn();
  render(<FormularioProducto onProductoCreado={onProductoCreado} />);
  return { usuario: userEvent.setup(), onProductoCreado };
}

const campoNombre = () => screen.getByLabelText('Nombre');
const campoPrecio = () => screen.getByLabelText('Precio ($)');
const botonRegistrar = () => screen.getByRole('button', { name: /registr/i });

describe('FormularioProducto', () => {
  test('valida los datos antes de enviar y no llama a la API si hay errores', async () => {
    const { usuario } = renderizar();

    await usuario.click(botonRegistrar());

    expect(campoNombre()).toHaveAccessibleDescription('El nombre del producto es obligatorio.');
    expect(campoPrecio()).toHaveAccessibleDescription('El precio debe ser un número entero mayor a cero.');
    expect(screen.getByRole('alert')).toHaveTextContent('Revisá los datos marcados antes de registrar el producto.');
    expect(crearProducto).not.toHaveBeenCalled();
  });

  test('registra el producto, informa el éxito y limpia los campos', async () => {
    const producto = { _id: 'p1', nombre: 'Pancho', precio: 3000 };
    crearProducto.mockResolvedValue(producto);
    const { usuario, onProductoCreado } = renderizar();

    await usuario.type(campoNombre(), '  Pancho  ');
    await usuario.type(campoPrecio(), '3000');
    await usuario.click(botonRegistrar());

    expect(crearProducto).toHaveBeenCalledWith({ nombre: 'Pancho', precio: 3000 });
    expect(await screen.findByRole('status')).toHaveTextContent(
      `Producto «Pancho» registrado a ${precio(3000)}.`
    );
    expect(campoNombre()).toHaveValue('');
    expect(campoPrecio()).toHaveValue(null);
    expect(onProductoCreado).toHaveBeenCalledWith(producto);
  });

  test('muestra el nombre repetido (409) junto al campo y conserva los datos', async () => {
    crearProducto.mockRejectedValue(
      new ApiError('Ya existe un producto llamado "pancho".', {
        status: 409,
        detalles: [{ campo: 'nombre', mensaje: 'Ya existe un producto con ese nombre (sin distinguir mayúsculas ni acentos).' }],
      })
    );
    const { usuario, onProductoCreado } = renderizar();

    await usuario.type(campoNombre(), 'pancho');
    await usuario.type(campoPrecio(), '100');
    await usuario.click(botonRegistrar());

    expect(await screen.findByRole('alert')).toHaveTextContent('Ya existe un producto llamado "pancho".');
    expect(campoNombre()).toHaveAccessibleDescription(
      'Ya existe un producto con ese nombre (sin distinguir mayúsculas ni acentos).'
    );
    expect(campoNombre()).toHaveValue('pancho');
    expect(onProductoCreado).not.toHaveBeenCalled();
  });

  test('informa un error de comunicación y permite reintentar con los mismos datos', async () => {
    crearProducto.mockRejectedValue(
      new ApiError('No se pudo conectar con el servidor. Verificá que el backend esté en funcionamiento.')
    );
    const { usuario } = renderizar();

    await usuario.type(campoNombre(), 'Pancho');
    await usuario.type(campoPrecio(), '3000');
    await usuario.click(botonRegistrar());

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo conectar con el servidor.');
    expect(campoNombre()).toHaveValue('Pancho');
    expect(botonRegistrar()).toBeEnabled();
  });

  test('un doble clic envía el producto una sola vez y desactiva el formulario mientras tanto', async () => {
    let resolver;
    crearProducto.mockReturnValue(new Promise((res) => (resolver = res)));
    const { usuario } = renderizar();

    await usuario.type(campoNombre(), 'Pancho');
    await usuario.type(campoPrecio(), '3000');
    await usuario.dblClick(botonRegistrar());

    expect(crearProducto).toHaveBeenCalledTimes(1);
    expect(botonRegistrar()).toHaveTextContent('Registrando…');
    expect(botonRegistrar()).toBeDisabled();
    resolver({ _id: 'p1', nombre: 'Pancho', precio: 3000 });
    expect(await screen.findByRole('status')).toBeInTheDocument();
  });
});
