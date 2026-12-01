import { useCallback, useEffect, useRef, useState } from "react";

export interface Ubicacion {
  latitud: number;
  longitud: number;
  /** Radio de error en metros que reporta el aparato. */
  precision: number;
}

export type EstadoUbicacion =
  | "buscando"
  | "listo"
  | "negado"
  | "sin_senal"
  | "no_soportado";

/*  Lee el GPS y lo sigue leyendo mientras la pantalla esté abierta: la
    primera lectura suele venir con 100 m de error y mejora en unos
    segundos parado en el mismo lugar, así que conviene esperar la buena
    en vez de quedarse con la primera.

    OJO: el navegador solo entrega ubicación en HTTPS o en localhost. Una
    promotora entrando desde el celular a http://192.168.x.x no va a
    recibir nada, y no es culpa del permiso.  */
export function useUbicacion() {
  const [ubicacion, setUbicacion] = useState<Ubicacion | null>(null);
  const [estado, setEstado] = useState<EstadoUbicacion>("buscando");
  const vigilancia = useRef<number | null>(null);

  const detener = useCallback(() => {
    if (vigilancia.current !== null) {
      navigator.geolocation.clearWatch(vigilancia.current);
      vigilancia.current = null;
    }
  }, []);

  const pedir = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setEstado("no_soportado");
      return;
    }

    detener();
    setEstado("buscando");

    vigilancia.current = navigator.geolocation.watchPosition(
      (pos) => {
        setUbicacion({
          latitud: pos.coords.latitude,
          longitud: pos.coords.longitude,
          precision: Math.round(pos.coords.accuracy)
        });
        setEstado("listo");
      },
      (err) => {
        setEstado(err.code === err.PERMISSION_DENIED ? "negado" : "sin_senal");
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
    );
  }, [detener]);

  useEffect(() => {
    pedir();
    return detener;
  }, [pedir, detener]);

  return { ubicacion, estado, reintentar: pedir };
}