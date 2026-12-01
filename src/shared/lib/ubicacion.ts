/*  Copia de la distancia que calcula el backend en src/lib/ubicacion.ts.

    Se repite a propósito: la pantalla necesita mostrar los metros y
    decidir si enciende el botón sin ir y venir al servidor en cada
    lectura del GPS. Quien manda sigue siendo el backend — él vuelve a
    medir y responde 409 si no cuadra. Si cambia el radio allá, cámbialo
    aquí también.  */
export const RADIO_ENTREGA_M = 150;

export interface Coordenada {
  latitud: number;
  longitud: number;
}

const RADIO_TIERRA_M = 6_371_000;

const aRadianes = (grados: number) => (grados * Math.PI) / 180;

export function distanciaEnMetros(a: Coordenada, b: Coordenada): number {
  const dLat = aRadianes(b.latitud - a.latitud);
  const dLon = aRadianes(b.longitud - a.longitud);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(aRadianes(a.latitud)) *
      Math.cos(aRadianes(b.latitud)) *
      Math.sin(dLon / 2) ** 2;

  return Math.round(2 * RADIO_TIERRA_M * Math.asin(Math.sqrt(h)));
}