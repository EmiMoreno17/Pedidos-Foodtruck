import mongoose from 'mongoose';
import { LARGO_MAXIMO_TEXTO } from '../utils/validaciones.js';

// Secuencia de estados del pedido, en el orden en que deben avanzar.
export const ESTADOS = ['recibido', 'en_preparacion', 'listo', 'entregado'];

// Entero mayor a cero y dentro del rango que JavaScript representa con exactitud.
const enteroPositivo = {
  validator: (valor) => Number.isSafeInteger(valor) && valor > 0,
  message: (props) => `El campo ${props.path} debe ser un número entero mayor a cero.`,
};

// El nombre y el precio unitario se copian del catálogo al crear el pedido (precio aplicado
// en la compra), para que un cambio posterior en el catálogo no altere el pedido.
const itemSchema = new mongoose.Schema(
  {
    // Producto del catálogo. No es obligatorio: los pedidos registrados antes del catálogo no lo tienen.
    producto: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Producto',
    },
    nombre: {
      type: String,
      required: [true, 'El nombre del ítem es obligatorio.'],
      trim: true,
      maxlength: [LARGO_MAXIMO_TEXTO, `El nombre del ítem no puede superar los ${LARGO_MAXIMO_TEXTO} caracteres.`],
    },
    cantidad: {
      type: Number,
      required: [true, 'La cantidad es obligatoria.'],
      validate: enteroPositivo,
    },
    precioUnitario: {
      type: Number,
      required: [true, 'El precio unitario es obligatorio.'],
      validate: enteroPositivo,
    },
  },
  { _id: false }
);

const pedidoSchema = new mongoose.Schema(
  {
    cliente: {
      type: String,
      required: [true, 'El cliente es obligatorio.'],
      trim: true,
      maxlength: [LARGO_MAXIMO_TEXTO, `El cliente no puede superar los ${LARGO_MAXIMO_TEXTO} caracteres.`],
    },
    items: {
      type: [itemSchema],
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: 'El pedido debe tener al menos un ítem.',
      },
    },
    total: {
      type: Number,
      required: [true, 'El total es obligatorio.'],
      validate: enteroPositivo,
    },
    estado: {
      type: String,
      enum: {
        values: ESTADOS,
        message: `El estado debe ser uno de: ${ESTADOS.join(', ')}.`,
      },
      default: 'recibido',
    },
  },
  {
    // createdAt se usa como fecha de creación del pedido.
    timestamps: true,
    versionKey: false,
  }
);

const Pedido = mongoose.model('Pedido', pedidoSchema);

export default Pedido;
