// Error con código HTTP. Lo lanzan los services y lo responde el manejador central de errores.
export class HttpError extends Error {
  constructor(status, mensaje, detalles) {
    super(mensaje);
    this.name = 'HttpError';
    this.status = status;
    this.detalles = detalles;
  }
}
