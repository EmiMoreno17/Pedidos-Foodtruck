import Pedido, { LARGO_MAXIMO_TEXTO } from '../models/Pedido.js';
import { HttpError } from '../utils/HttpError.js';

const esObjeto = (valor) => typeof valor === 'object' && valor !== null && !Array.isArray(valor);

// Entero mayor a cero. No acepta números escritos como texto (por ejemplo, "2").
const esEnteroPositivo = (valor) => Number.isSafeInteger(valor) && valor > 0;

function validarTexto(valor, campo, etiqueta, errores) {
  if (typeof valor !== 'string' || valor.trim() === '') {
    errores.push({ campo, mensaje: `${etiqueta} es obligatorio y debe ser un texto.` });
  } else if (valor.trim().length > LARGO_MAXIMO_TEXTO) {
    errores.push({ campo, mensaje: `${etiqueta} no puede superar los ${LARGO_MAXIMO_TEXTO} caracteres.` });
  }
}

// Revisa todos los datos y devuelve la lista completa de errores encontrados.
function validarDatosPedido(datos) {
  if (!esObjeto(datos)) {
    return [
      {
        campo: 'body',
        mensaje: 'El cuerpo de la solicitud debe ser un objeto JSON con los datos del pedido.',
      },
    ];
  }

  const errores = [];

  validarTexto(datos.cliente, 'cliente', 'El cliente', errores);

  if (!Array.isArray(datos.items) || datos.items.length === 0) {
    errores.push({ campo: 'items', mensaje: 'El pedido debe tener al menos un ítem.' });
    return errores;
  }

  datos.items.forEach((item, indice) => {
    const base = `items[${indice}]`;

    if (!esObjeto(item)) {
      errores.push({
        campo: base,
        mensaje: 'Cada ítem debe ser un objeto con nombre, cantidad y precio unitario.',
      });
      return;
    }

    validarTexto(item.nombre, `${base}.nombre`, 'El nombre del ítem', errores);

    if (!esEnteroPositivo(item.cantidad)) {
      errores.push({
        campo: `${base}.cantidad`,
        mensaje: 'La cantidad debe ser un número entero mayor a cero.',
      });
    }

    if (!esEnteroPositivo(item.precioUnitario)) {
      errores.push({
        campo: `${base}.precioUnitario`,
        mensaje: 'El precio unitario debe ser un número entero mayor a cero.',
      });
    }
  });

  return errores;
}

function calcularTotal(items) {
  return items.reduce((suma, item) => suma + item.cantidad * item.precioUnitario, 0);
}

// Crea un pedido a partir de los datos recibidos.
// Solo se toman cliente e ítems: el total, el estado y la fecha los define el backend.
export async function crearPedido(datos) {
  const errores = validarDatosPedido(datos);
  if (errores.length > 0) {
    throw new HttpError(400, 'Los datos del pedido no son válidos.', errores);
  }

  const items = datos.items.map(({ nombre, cantidad, precioUnitario }) => ({
    nombre: nombre.trim(),
    cantidad,
    precioUnitario,
  }));

  const total = calcularTotal(items);
  if (!Number.isSafeInteger(total)) {
    throw new HttpError(400, 'Los datos del pedido no son válidos.', [
      { campo: 'items', mensaje: 'El total del pedido supera el máximo permitido.' },
    ]);
  }

  return Pedido.create({
    cliente: datos.cliente.trim(),
    items,
    total,
  });
}

// Devuelve todos los pedidos (pendientes y entregados), del más nuevo al más antiguo.
// El _id desempata los pedidos creados en el mismo milisegundo, para que el orden sea siempre el mismo.
export async function listarPedidos() {
  return Pedido.find().sort({ createdAt: -1, _id: -1 }).lean();
}
