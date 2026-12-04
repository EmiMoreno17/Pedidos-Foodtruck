import { useCallback, useEffect, useState } from 'react';

// Ejecuta una consulta a la API y expone sus estados: { datos, cargando, error, recargar }.
//
// - consulta: función que devuelve una promesa (por ejemplo, listarPendientes). Debe ser estable.
// - claveExterna: cuando cambia, la consulta se vuelve a ejecutar (por ejemplo, después de
//   crear un pedido en otra sección).
//
// Mientras se recarga se conservan los datos anteriores, para que la lista no desaparezca.
// Si llega la respuesta de una consulta vieja, se descarta.
export function useConsulta(consulta, claveExterna = 0) {
  const [version, setVersion] = useState(0);
  const clave = `${claveExterna}-${version}`;
  const [resultado, setResultado] = useState({ clave: null, datos: null, error: null });

  useEffect(() => {
    let vigente = true;
    consulta().then(
      (datos) => {
        if (vigente) setResultado({ clave, datos, error: null });
      },
      (error) => {
        if (vigente) setResultado((anterior) => ({ clave, datos: anterior.datos, error }));
      }
    );
    return () => {
      vigente = false;
    };
  }, [consulta, clave]);

  const recargar = useCallback(() => setVersion((v) => v + 1), []);
  const cargando = resultado.clave !== clave;

  return {
    datos: resultado.datos,
    cargando,
    error: cargando ? null : resultado.error,
    recargar,
  };
}
