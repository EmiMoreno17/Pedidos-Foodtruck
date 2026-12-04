import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { FormularioPedido } from './FormularioPedido.jsx';
import { ApiError } from '../services/api.js';
import { crearPedido } from '../services/pedidosService.js';
import { formatearPrecio } from '../utils/formato.js';

// Precio tal como lo lee Testing Library: normaliza el espacio especial (U+00A0) que usa Intl a un espacio común.
const precio = (valor) => formatearPrecio(valor).replace(/\u00a0/g, ' ');

vi.mock('../services/pedidosService.js');

const HAMBURGUESA = { _id: 'a'.repeat(24), nombre: 'Hamburguesa', precio: 5000 };
const GASEOSA = { _id: 'b'.repeat(24), nombre: 'Gaseosa', precio: 1500 };

function renderizar(props = {}) {
  const onPedidoCreado = vi.fn();
  const onRecargarProductos = vi.fn();
  render(
    <FormularioPedido
      productos={[HAMBURGUESA, GASEOSA]}
      cargandoProductos={false}
      errorProductos={null}
      onRecargarProductos={onRecargarProductos}
      onPedidoCreado={onPedidoCreado}
      {...props}
    />
  );
  return { usuario: userEvent.setup(), onPedidoCreado, onRecargarProductos };
}

const botonRegistrar = () => screen.getByRole('button', { name: /registr/i });
const selectores = () => screen.getAllByLabelText('Producto');
const cantidades = () => screen.getAllByLabelText('Cantidad');
const totalEstimado = () => screen.getByText(/Total estimado/);

async function completarFila(usuario, indice, producto, cantidad) {
  await usuario.selectOptions(selectores()[indice], producto._id);
  await usuario.clear(cantidades()[indice]);
  await usuario.type(cantidades()[indice], String(cantidad));
}

describe('FormularioPedido: estado del catálogo', () => {
  test('mientras se carga el catálogo, lo informa y desactiva el formulario', () => {
    renderizar({ productos: null, cargandoProductos: true });

    expect(screen.getByText('Cargando productos del catálogo…')).toBeInTheDocument();
    expect(botonRegistrar()).toBeDisabled();
  });

  test('si el catálogo no se pudo cargar, muestra el error y permite reintentar', async () => {
    const { usuario, onRecargarProductos } = renderizar({
      productos: null,
      errorProductos: new Error('No se pudo conectar con el servidor.'),
    });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'No se pudieron cargar los productos del catálogo: No se pudo conectar con el servidor.'
    );
    expect(botonRegistrar()).toBeDisabled();
    await usuario.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRecargarProductos).toHaveBeenCalledTimes(1);
  });

  test('si el catálogo está vacío, informa que primero hay que cargar productos', () => {
    renderizar({ productos: [] });

    expect(
      screen.getByText('Todavía no hay productos en el catálogo. Cargalos primero en la sección «Productos».')
    ).toBeInTheDocument();
    expect(botonRegistrar()).toBeDisabled();
  });
});

describe('FormularioPedido: elegir productos', () => {
  test('la lista muestra los productos del catálogo con su precio', () => {
    renderizar();

    const opciones = within(selectores()[0]).getAllByRole('option').map((opcion) => opcion.textContent);
    expect(opciones).toEqual([
      'Elegí un producto…',
      `Hamburguesa — ${formatearPrecio(5000)}`,
      `Gaseosa — ${formatearPrecio(1500)}`,
    ]);
  });

  test('muestra el precio del catálogo (sin campo editable) y el subtotal', async () => {
    const { usuario } = renderizar();

    await completarFila(usuario, 0, HAMBURGUESA, 2);

    const fila = screen.getByRole('group', { name: 'Ítem 1' });
    expect(within(fila).getByText('Precio unitario').nextSibling).toHaveTextContent(precio(5000));
    expect(within(fila).getByText('Subtotal').nextSibling).toHaveTextContent(precio(10000));
    // El único campo numérico de la fila es la cantidad: el precio no se puede editar.
    expect(within(fila).getAllByRole('spinbutton')).toEqual([cantidades()[0]]);
  });

  test('calcula el total estimado, incluso con el mismo producto en dos filas', async () => {
    const { usuario } = renderizar();

    await completarFila(usuario, 0, HAMBURGUESA, 1);
    await usuario.click(screen.getByRole('button', { name: '+ Agregar ítem' }));
    await completarFila(usuario, 1, HAMBURGUESA, 2);

    expect(totalEstimado()).toHaveTextContent(precio(15000));
  });

  test('pide elegir un producto antes de enviar', async () => {
    const { usuario } = renderizar();

    await usuario.type(screen.getByLabelText('Cliente (nombre y apellido)'), 'Ana');
    await usuario.click(botonRegistrar());

    expect(selectores()[0]).toHaveAccessibleDescription('Elegí un producto.');
    expect(crearPedido).not.toHaveBeenCalled();
  });
});

describe('FormularioPedido: registrar', () => {
  test('envía solo el producto y la cantidad, e informa el total calculado por el backend', async () => {
    // El backend calcula 12000 (por ejemplo, porque el precio cambió): el aviso debe mostrar ese total.
    const pedido = { _id: 'p1', cliente: 'Ana', total: 12000 };
    crearPedido.mockResolvedValue(pedido);
    const { usuario, onPedidoCreado } = renderizar();

    await usuario.type(screen.getByLabelText('Cliente (nombre y apellido)'), '  Ana  ');
    await completarFila(usuario, 0, HAMBURGUESA, 2);
    await usuario.click(botonRegistrar());

    expect(crearPedido).toHaveBeenCalledWith({
      cliente: 'Ana',
      items: [{ productoId: HAMBURGUESA._id, cantidad: 2 }],
    });
    expect(await screen.findByRole('status')).toHaveTextContent(
      `Pedido de Ana registrado. Total: ${precio(12000)}`
    );
    expect(onPedidoCreado).toHaveBeenCalledWith(pedido);
    expect(screen.getByLabelText('Cliente (nombre y apellido)')).toHaveValue('');
    expect(selectores()[0]).toHaveValue('');
  });

  test('muestra junto al ítem el error de producto inexistente devuelto por el backend', async () => {
    crearPedido.mockRejectedValue(
      new ApiError('Los datos del pedido no son válidos.', {
        status: 400,
        detalles: [{ campo: 'items[0].productoId', mensaje: 'No existe un producto con ese id.' }],
      })
    );
    const { usuario, onPedidoCreado } = renderizar();

    await usuario.type(screen.getByLabelText('Cliente (nombre y apellido)'), 'Ana');
    await completarFila(usuario, 0, HAMBURGUESA, 1);
    await usuario.click(botonRegistrar());

    expect(await screen.findByRole('alert')).toHaveTextContent('Los datos del pedido no son válidos.');
    expect(selectores()[0]).toHaveAccessibleDescription('No existe un producto con ese id.');
    expect(onPedidoCreado).not.toHaveBeenCalled();
  });

  test('un doble clic registra el pedido una sola vez', async () => {
    let resolver;
    crearPedido.mockReturnValue(new Promise((res) => (resolver = res)));
    const { usuario } = renderizar();

    await usuario.type(screen.getByLabelText('Cliente (nombre y apellido)'), 'Ana');
    await completarFila(usuario, 0, GASEOSA, 1);
    await usuario.dblClick(botonRegistrar());

    expect(crearPedido).toHaveBeenCalledTimes(1);
    expect(botonRegistrar()).toBeDisabled();
    resolver({ _id: 'p1', cliente: 'Ana', total: 1500 });
    expect(await screen.findByRole('status')).toBeInTheDocument();
  });
});
