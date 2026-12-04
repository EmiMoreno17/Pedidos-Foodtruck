import Pedido, { ESTADOS, LARGO_MAXIMO_TEXTO } from '../models/Pedido.js';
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

// Último estado de la secuencia: los pedidos en este estado ya no están pendientes.
const ESTADO_ENTREGADO = ESTADOS[ESTADOS.length - 1];

// Devuelve los pedidos que todavía no fueron entregados, del más antiguo al más nuevo.
export async function listarPendientes() {
  return Pedido.find({ estado: { $ne: ESTADO_ENTREGADO } })
    .sort({ createdAt: 1, _id: 1 })
    .lean();
}

// Formato de los ids de MongoDB: 24 caracteres hexadecimales.
const esIdValido = (id) => typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id);

// Explica por qué no se permite pasar del estado actual al solicitado.
function mensajeTransicionInvalida(estadoActual, estadoSolicitado, estadoSiguiente) {
  const indiceActual = ESTADOS.indexOf(estadoActual);
  const indiceSolicitado = ESTADOS.indexOf(estadoSolicitado);

  if (indiceSolicitado === indiceActual) {
    return `El pedido ya está en el estado "${estadoActual}". Solo puede pasar a "${estadoSiguiente}".`;
  }
  if (indiceSolicitado < indiceActual) {
    return `No se puede retroceder de estado: el pedido está en "${estadoActual}" y solo puede pasar a "${estadoSiguiente}".`;
  }
  return `No se pueden saltear estados: el pedido está en "${estadoActual}" y solo puede pasar a "${estadoSiguiente}".`;
}

// Avanza el pedido al estado solicitado, que debe ser exactamente el siguiente de la secuencia.
export async function avanzarEstado(id, datos) {
  if (!esIdValido(id)) {
    throw new HttpError(400, 'El id del pedido no es válido.', [
      { campo: 'id', mensaje: 'El id debe tener 24 caracteres hexadecimales.' },
    ]);
  }

  const estadoSolicitado = esObjeto(datos) ? datos.estado : undefined;
  if (typeof estadoSolicitado !== 'string' || !ESTADOS.includes(estadoSolicitado)) {
    throw new HttpError(400, 'El estado solicitado no es válido.', [
      { campo: 'estado', mensaje: `El estado es obligatorio y debe ser uno de: ${ESTADOS.join(', ')}.` },
    ]);
  }

  const pedido = await Pedido.findById(id).lean();
  if (!pedido) {
    throw new HttpError(404, 'No existe un pedido con ese id.');
  }

  const estadoActual = pedido.estado;
  const estadoSiguiente = ESTADOS[ESTADOS.indexOf(estadoActual) + 1] ?? null;
  const detalles = { estadoActual, estadoSolicitado, estadoSiguiente };

  if (estadoSiguiente === null) {
    throw new HttpError(409, 'El pedido ya fue entregado y no puede avanzar.', detalles);
  }

  if (estadoSolicitado !== estadoSiguiente) {
    throw new HttpError(409, mensajeTransicionInvalida(estadoActual, estadoSolicitado, estadoSiguiente), detalles);
  }

  // Solo actualiza si el estado sigue siendo el que se leyó. Si otra solicitud lo cambió
  // en el medio (por ejemplo, dos clics a la vez), no encuentra coincidencia y no salta estados.
  const actualizado = await Pedido.findOneAndUpdate(
    { _id: id, estado: estadoActual },
    { $set: { estado: estadoSolicitado } },
    { returnDocument: 'after', runValidators: true }
  ).lean();

  if (!actualizado) {
    throw new HttpError(
      409,
      'El estado del pedido fue modificado por otra solicitud. Volvé a consultarlo.',
      detalles
    );
  }

  return actualizado;
}
