// Campo de formulario con etiqueta y mensaje de error accesible.
// Las demás props (type, value, onChange, maxLength, ...) se pasan al <input>.
export function CampoFormulario({ id, etiqueta, error, className = '', ...propsInput }) {
  const idError = `${id}-error`;

  return (
    <div className={`campo ${className}`}>
      <label htmlFor={id}>{etiqueta}</label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? idError : undefined}
        {...propsInput}
      />
      {error && (
        <p id={idError} className="campo-error">
          {error}
        </p>
      )}
    </div>
  );
}
