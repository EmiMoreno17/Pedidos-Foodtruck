import request from 'supertest';
import app from '../src/app.js';

// Funciones de apoyo para los tests. Las solicitudes van a la aplicación Express
// (src/app.js) sin levantar el servidor: supertest la ejecuta en memoria.

export const api = () => request(app);

// Id con formato válido que no corresponde a ningún documento.
export const ID_INEXISTENTE = '0123456789abcdef01234567';

// Registra un producto por la API y devuelve el producto creado.
export async function crearProducto(nombre, precio) {
  const respuesta = await api().post('/api/productos').send({ nombre, precio });
  if (respuesta.status !== 201) {
    throw new Error(`No se pudo crear el producto de prueba: ${JSON.stringify(respuesta.body)}`);
  }
  return respuesta.body.data;
}

// Registra un pedido por la API y devuelve el pedido creado.
export async function crearPedido(cliente, items) {
  const respuesta = await api().post('/api/pedidos').send({ cliente, items });
  if (respuesta.status !== 201) {
    throw new Error(`No se pudo crear el pedido de prueba: ${JSON.stringify(respuesta.body)}`);
  }
  return respuesta.body.data;
}

// Avanza un pedido por la API hasta el estado indicado, paso por paso.
export async function avanzarHasta(pedido, estadoFinal) {
  const secuencia = ['en_preparacion', 'listo', 'entregado'];
  for (const estado of secuencia.slice(0, secuencia.indexOf(estadoFinal) + 1)) {
    const respuesta = await api().patch(`/api/pedidos/${pedido._id}/estado`).send({ estado });
    if (respuesta.status !== 200) {
      throw new Error(`No se pudo avanzar el pedido de prueba: ${JSON.stringify(respuesta.body)}`);
    }
  }
}

// Campos de los detalles de un error de validación (400).
export const camposConError = (respuesta) => respuesta.body.error.detalles.map((detalle) => detalle.campo);
