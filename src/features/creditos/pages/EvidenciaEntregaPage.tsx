import { useEffect, useState } from "react";

import { Link, useParams } from "react-router-dom";

import { ExternalLink, MapPin } from "lucide-react";

import {
  Alert,
  Breadcrumb,
  Button,
  CabeceraDetalle,
  DataItem,
  DataList,
  Spinner,
} from "../../../shared/ui";

import { formatearFechaHora, formatearMoneda } from "../../../shared/lib/formato";

import { FotoProtegida } from "../components/FotoProtegida";
import { obtenerEvidenciaEntrega } from "../api/creditos.api";
import type { EntregaCampo, EvidenciaEntrega, TipoFotoEntrega } from "../types";

/*  Lo que la promotora capturó al entregar el crédito en campo.

    Es la otra mitad de EntregaCreditoPage: allá se suben las fotos y las
    coordenadas, aquí se revisan desde la oficina. Sin esta pantalla la
    evidencia se guardaba y nadie podía verla.

    Las tres fotos se suben en una sola petición, así que comparten la
    hora exacta. Por eso la hora va una vez arriba y no repetida debajo
    de cada imagen: tres veces el mismo minuto aparenta un dato que no
    tenemos.  */

const FOTOS: { tipo: TipoFotoEntrega; titulo: string; nota: string }[] = [
  {
    tipo: "FACHADA",
    titulo: "Fachada del domicilio",
    nota: "Prueba de que la promotora estuvo en el domicilio",
  },
  {
    tipo: "FIRMA",
    titulo: "Firma de recibido",
    nota: "La firma se captura en papel y se fotografía",
  },
  {
    tipo: "ENTREGA",
    titulo: "Entrega del efectivo",
    nota: "El cliente con el dinero en mano",
  },
];

/*  Clases completas, no interpoladas: Tailwind escanea texto y
    `border-${tono}-200` no genera nada.  */
const TONOS = {
  ok: "border-green-200 bg-green-50",
  aviso: "border-amber-200 bg-amber-50",
  alerta: "border-red-200 bg-red-50",
} as const;

const TONOS_TEXTO = {
  ok: "text-green-900",
  aviso: "text-amber-900",
  alerta: "text-red-900",
} as const;

/*  Tres estados, no dos. El que más importa es el primero: una entrega
    sin distancia NO es una verificación fallida, es que el domicilio no
    tenía coordenadas y no hubo contra qué medir. Mostrarla como "no
    verificada" a secas hace que parezca un problema donde no lo hay.  */
function estadoUbicacion(entrega: EntregaCampo) {
  if (entrega.distancia_m === null) {
    return {
      tono: "aviso" as const,
      titulo: "Sin domicilio de referencia",
      detalle:
        "El domicilio del cliente no tenía coordenadas registradas, así que no hubo contra qué comparar. Esta entrega las sembró: las próximas entregas de este cliente se miden contra este punto.",
    };
  }

  if (entrega.verificada) {
    return {
      tono: "ok" as const,
      titulo: `Verificada · a ${entrega.distancia_m} m del domicilio`,
      detalle:
        "La promotora estaba dentro del radio permitido en el momento de registrar la entrega.",
    };
  }

  return {
    tono: "alerta" as const,
    titulo: `Fuera del radio · a ${entrega.distancia_m} m del domicilio`,
    detalle:
      "La entrega se registró desde un punto más lejano de lo permitido. Conviene revisarla.",
  };
}

export function EvidenciaEntregaPage() {
  const { id } = useParams<{ id: string }>();
  const idNumerico = Number(id);

  const [datos, setDatos] = useState<EvidenciaEntrega | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (Number.isNaN(idNumerico)) {
      setError("Identificador inválido");
      setCargando(false);
      return;
    }

    let vivo = true;
    setCargando(true);

    obtenerEvidenciaEntrega(idNumerico)
      .then((d) => {
        if (vivo) setDatos(d);
      })
      .catch((e: any) => {
        if (vivo) {
          setError(e?.response?.data?.message ?? "No se pudo cargar la evidencia.");
        }
      })
      .finally(() => {
        if (vivo) setCargando(false);
      });

    return () => {
      vivo = false;
    };
  }, [idNumerico]);

  const migas = [
    { label: "Créditos", ruta: "/creditos" },
    {
      label: datos ? `Crédito ${datos.credito.numero_credito}` : "Crédito",
      ruta: datos ? `/creditos/${datos.credito.id}` : undefined,
    },
    { label: "Evidencia de entrega" },
  ];

  if (cargando) {
    return (
      <>
        <Breadcrumb items={migas} />
        <div className="py-20">
          <Spinner centered size="lg" />
        </div>
      </>
    );
  }

  if (error || !datos) {
    return (
      <>
        <Breadcrumb items={migas} />
        <Alert variant="error" title="No se pudo abrir la evidencia">
          {error ?? "Error desconocido."}
        </Alert>
      </>
    );
  }

  const { credito, entrega, documentos } = datos;

  return (
    <>
      <Breadcrumb items={migas} />

      <CabeceraDetalle
        titulo={`Crédito ${credito.numero_credito}`}
        contexto={[
          credito.nombre,
          `Cliente ${credito.numero_cliente}`,
          credito.zona && `Zona ${credito.zona}-${credito.sector}`,
        ]}
        acciones={
          <Link to={`/creditos/${credito.id}`}>
            <Button variant="secondary" size="sm">
              Ver crédito
            </Button>
          </Link>
        }
      />

      {/*  Entregado desde la oficina: no es un error ni un hueco, es que
           ese crédito nunca pasó por el flujo de campo.  */}
      {!entrega ? (
        <Alert variant="info" title="Sin evidencia de campo">
          Este crédito no se entregó con el flujo de campo, así que no hay fotos ni
          coordenadas que mostrar. Solo las entregas registradas desde el celular de
          la promotora guardan evidencia.
        </Alert>
      ) : (
        <>
          <BloqueUbicacion entrega={entrega} />

          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5 lg:p-6">
            <DataList titulo="La entrega" columnas={2}>
              <DataItem label="Recibió">
                {entrega.atiende_titular
                  ? "El titular"
                  : entrega.nombre_recibe}
              </DataItem>
              <DataItem label="Fecha y hora">
                {formatearFechaHora(entrega.fecha)}
              </DataItem>
              <DataItem
                label="Monto entregado"
                detalle={
                  Number(entrega.monto_entregado) !==
                  Number(credito.monto_entregar)
                    ? `El crédito calculaba ${formatearMoneda(credito.monto_entregar)}`
                    : undefined
                }
              >
                {formatearMoneda(entrega.monto_entregado)}
              </DataItem>
              <DataItem label="Registró">{entrega.usuario}</DataItem>

              {/*  Lo que solo importa cuando pasa. DataItem pinta "—"
                   cuando está vacío, así que estos van condicionados
                   para no dejar renglones muertos.  */}
              {Number(entrega.multas) > 0 && (
                <DataItem label="Multas cobradas">
                  {formatearMoneda(entrega.multas)}
                </DataItem>
              )}
              {entrega.motivo && (
                <DataItem label="Observaciones">{entrega.motivo}</DataItem>
              )}
            </DataList>
          </div>

          <section className="mt-6">
            <h2 className="text-base font-bold text-slate-900">Fotos de la entrega</h2>
            <p className="mt-1 text-sm text-slate-500">
              Las tres se tomaron en el domicilio y se subieron juntas. Haz clic en
              cualquiera para verla completa.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-3">
              {FOTOS.map((f) => {
                const doc = documentos.find((d) => d.tipo === f.tipo);

                return (
                  <figure key={f.tipo}>
                    {doc ? (
                      <FotoProtegida id={doc.id} alt={f.titulo} />
                    ) : (
                      <div className="flex aspect-[3/4] items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 text-center text-sm text-slate-500">
                        No se capturó
                      </div>
                    )}
                    <figcaption className="mt-2">
                      <p className="text-sm font-semibold text-slate-900">{f.titulo}</p>
                      <p className="text-xs text-slate-500">{f.nota}</p>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </section>
        </>
      )}
    </>
  );
}

function BloqueUbicacion({ entrega }: { entrega: EntregaCampo }) {
  const estado = estadoUbicacion(entrega);

  const lat = entrega.latitud ? Number(entrega.latitud) : null;
  const lng = entrega.longitud ? Number(entrega.longitud) : null;
  const hayPunto = lat !== null && lng !== null;

  return (
    <section className={`rounded-xl border p-5 lg:p-6 ${TONOS[estado.tono]}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <MapPin
            size={20}
            className={`mt-0.5 shrink-0 ${TONOS_TEXTO[estado.tono]}`}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className={`font-semibold ${TONOS_TEXTO[estado.tono]}`}>
              {estado.titulo}
            </p>
            <p className="mt-1 max-w-prose text-sm text-slate-700">{estado.detalle}</p>

            <p className="mt-2 text-xs text-slate-600 tabular-nums">
              {hayPunto && (
                <>
                  {lat!.toFixed(6)}, {lng!.toFixed(6)}
                </>
              )}
              {entrega.precision_m !== null && (
                <> · precisión del GPS ±{entrega.precision_m} m</>
              )}
            </p>
          </div>
        </div>

        {/*  Enlace a Maps en vez de geocodificación inversa: el nombre de
             la calle se cobra por consulta y el punto en el mapa dice lo
             mismo cuando alguien necesita revisarlo.  */}
        {hayPunto && (
          <a
            href={`https://www.google.com/maps?q=${lat},${lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0"
          >
            <Button variant="secondary" size="sm">
              <ExternalLink size={16} aria-hidden="true" />
              Ver en el mapa
            </Button>
          </a>
        )}
      </div>
    </section>
  );
}