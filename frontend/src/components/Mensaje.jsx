// Aviso para el usuario. tipo: 'info' | 'exito' | 'error'.
// Los errores usan role="alert" para que los lectores de pantalla los anuncien.
export function Mensaje({ tipo = 'info', children }) {
  return (
    <div className={`mensaje mensaje-${tipo}`} role={tipo === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}
