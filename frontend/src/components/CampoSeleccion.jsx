// Lista desplegable con etiqueta y mensaje de error accesible.
// opciones: [{ valor, texto }]. textoVacio es la primera opción, sin valor (por ejemplo, "Elegí…").
// Las demás props (value, onChange, disabled, ...) se pasan al <select>.
export function CampoSeleccion({ id, etiqueta, error, opciones, textoVacio, className = '', ...propsSelect }) {
  const idError = `${id}-error`;

  return (
    <div className={`campo ${className}`}>
      <label htmlFor={id}>{etiqueta}</label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? idError : undefined}
        {...propsSelect}
      >
        {textoVacio && <option value="">{textoVacio}</option>}
        {opciones.map(({ valor, texto }) => (
          <option key={valor} value={valor}>
            {texto}
          </option>
        ))}
      </select>
      {error && (
        <p id={idError} className="campo-error">
          {error}
        </p>
      )}
    </div>
  );
}
