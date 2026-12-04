import mongoose from 'mongoose';
import { LARGO_MAXIMO_TEXTO } from '../utils/validaciones.js';

// Comparación de nombres en español sin distinguir mayúsculas ni acentos
// ("Hamburguesa", "hamburguesa" y "Hamburguésa" se consideran iguales).
export const COLLATION_NOMBRE = { locale: 'es', strength: 1 };

const productoSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: [true, 'El nombre del producto es obligatorio.'],
      trim: true,
      maxlength: [
        LARGO_MAXIMO_TEXTO,
        `El nombre del producto no puede superar los ${LARGO_MAXIMO_TEXTO} caracteres.`,
      ],
    },
    precio: {
      type: Number,
      required: [true, 'El precio es obligatorio.'],
      validate: {
        validator: (valor) => Number.isSafeInteger(valor) && valor > 0,
        message: 'El precio debe ser un número entero mayor a cero.',
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// La base de datos impide nombres repetidos, aunque lleguen dos altas al mismo tiempo.
productoSchema.index({ nombre: 1 }, { unique: true, collation: COLLATION_NOMBRE });

const Producto = mongoose.model('Producto', productoSchema);

export default Producto;
