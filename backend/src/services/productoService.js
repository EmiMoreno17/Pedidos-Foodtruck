import Producto, { COLLATION_NOMBRE } from '../models/Producto.js';
import { HttpError } from '../utils/HttpError.js';
import { esEnteroPositivo, esIdValido, esObjeto, validarTexto } from '../utils/validaciones.js';

// Código de error de MongoDB para una clave única repetida.
const CLAVE_DUPLICADA = 11000;

const ERROR_PRECIO = { campo: 'precio', mensaje: 'El precio debe ser un número entero mayor a cero.' };

function validarDatosProducto(datos) {
  if (!esObjeto(datos)) {
    return [
      {
        campo: 'body',
        mensaje: 'El cuerpo de la solicitud debe ser un objeto JSON con los datos del producto.',
      },
    ];
  }

  const errores = [];
  validarTexto(datos.nombre, 'nombre', 'El nombre del producto', errores);
  if (!esEnteroPositivo(datos.precio)) {
    errores.push(ERROR_PRECIO);
  }
  return errores;
}

// Registra un producto. El índice único del modelo rechaza los nombres repetidos.
export async function crearProducto(datos) {
  const errores = validarDatosProducto(datos);
  if (errores.length > 0) {
    throw new HttpError(400, 'Los datos del producto no son válidos.', errores);
  }

  const nombre = datos.nombre.trim();

  try {
    return await Producto.create({ nombre, precio: datos.precio });
  } catch (error) {
    if (error?.code === CLAVE_DUPLICADA) {
      throw new HttpError(409, `Ya existe un producto llamado "${nombre}".`, [
        {
          campo: 'nombre',
          mensaje: 'Ya existe un producto con ese nombre (sin distinguir mayúsculas ni acentos).',
        },
      ]);
    }
    throw error;
  }
}

// Devuelve todos los productos en orden alfabético (sin distinguir mayúsculas ni acentos).
export async function listarProductos() {
  return Producto.find().collation(COLLATION_NOMBRE).sort({ nombre: 1, _id: 1 }).lean();
}

// Modifica el precio de un producto. Cualquier otro dato recibido se ignora.
export async function actualizarPrecio(id, datos) {
  if (!esIdValido(id)) {
    throw new HttpError(400, 'El id del producto no es válido.', [
      { campo: 'id', mensaje: 'El id debe tener 24 caracteres hexadecimales.' },
    ]);
  }

  const precio = esObjeto(datos) ? datos.precio : undefined;
  if (!esEnteroPositivo(precio)) {
    throw new HttpError(400, 'Los datos del producto no son válidos.', [ERROR_PRECIO]);
  }

  const actualizado = await Producto.findByIdAndUpdate(
    id,
    { $set: { precio } },
    { returnDocument: 'after', runValidators: true }
  ).lean();

  if (!actualizado) {
    throw new HttpError(404, 'No existe un producto con ese id.');
  }

  return actualizado;
}
