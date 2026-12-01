import { useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { Camera, Check, MapPin, RefreshCw } from "lucide-react";

import { Alert, Breadcrumb, Button, Input, Select, Spinner, Textarea } from "../../../shared/ui";

import { mensajeDeError } from "../../../shared/api/client";
import { formatearMoneda } from "../../../shared/lib/formato";
import { RADIO_ENTREGA_M, distanciaEnMetros } from "../../../shared/lib/ubicacion";
import { useUbicacion } from "../../../shared/hooks/useUbicacion";

import { registrarEntrega } from "../api/creditos.api";
import { useCreditoDetalle } from "../hooks/useCreditoDetalle";

/*  Entrega en campo, pensada para el celular de la promotora.

    El botón no se enciende hasta que hay tres fotos y una ubicación
    dentro del radio. Si el cliente todavía no tiene punto de
    referencia, se deja pasar y esta entrega lo siembra.

    Cada foto guarda la coordenada del momento en que se tomó, no la del
    envío: la visita dura minutos y la promotora se mueve.
*/

const FOTOS = [
  { id: "fachada", etiqueta: "Fachada", ayuda: "La entrada de la casa, desde la calle." },
  { id: "entrega", etiqueta: "Entrega", ayuda: "El dinero y la credencial." },
  { id: "firma", etiqueta: "Firma", ayuda: "El cliente firmando de recibido." }
] as const;

type IdFoto = (typeof FOTOS)[number]["id"];

interface FotoTomada {
  archivo: File;
  vista: string;
  latitud: number | null;
  longitud: number | null;
  precision: number | null;
}

export function EntregaCreditoPage() {
  const { id } = useParams<{ id: string }>();
  const idNumerico = Number(id);
  const navigate = useNavigate();

  const { detalle, cargando, error } = useCreditoDetalle(idNumerico);
  const { ubicacion, estado, reintentar } = useUbicacion();

  const [fotos, setFotos] = useState<Partial<Record<IdFoto, FotoTomada>>>({});
  const [atiendeTitular, setAtiendeTitular] = useState("si");
  const [nombreRecibe, setNombreRecibe] = useState("");
  const [motivo, setMotivo] = useState("");

  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const candado = useRef(false);

  const migas = [
    { label: "Créditos", ruta: "/creditos" },
    { label: detalle ? `Crédito ${detalle.credito.numero_credito}` : "Crédito" },
    { label: "Entrega" }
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

  if (error || !detalle) {
    return (
      <>
        <Breadcrumb items={migas} />
        <Alert variant="error" title="No se pudo abrir el crédito">
          {error ?? "Error desconocido."}
        </Alert>
      </>
    );
  }

  const { credito, cliente } = detalle;

  if (credito.estatus !== "NO ENTREGADO") {
    return (
      <>
        <Breadcrumb items={migas} />
        <Alert variant="warning" title={`El crédito ya está ${credito.estatus}`}>
          Solo se puede entregar un crédito que todavía no se ha entregado.
        </Alert>
        <div className="mt-4">
          <Button variant="secondary" onClick={() => navigate(`/creditos/${credito.id}`)}>
            Ver el crédito
          </Button>
        </div>
      </>
    );
  }

  /*  Punto del domicilio. Si el cliente no lo tiene —los migrados no lo
      van a tener— no hay contra qué comparar y esta entrega lo siembra.  */
  const referencia =
    cliente.domicilio?.latitud != null && cliente.domicilio?.longitud != null
      ? {
          latitud: Number(cliente.domicilio.latitud),
          longitud: Number(cliente.domicilio.longitud)
        }
      : null;

  const distancia =
    referencia && ubicacion ? distanciaEnMetros(referencia, ubicacion) : null;

  const dentroDelRadio = distancia === null || distancia <= RADIO_ENTREGA_M;

  const completas = FOTOS.every((f) => fotos[f.id]);
  const faltaNombre = atiendeTitular === "no" && !nombreRecibe.trim();

  const puedeEnviar =
    completas && !!ubicacion && dentroDelRadio && !faltaNombre && !enviando;

  const tomarFoto = (idFoto: IdFoto, archivo: File | undefined) => {
    if (!archivo) return;

    setFotos((previas) => {
      // Se libera la vista previa anterior para no acumular memoria.
      const anterior = previas[idFoto];
      if (anterior) URL.revokeObjectURL(anterior.vista);

      return {
        ...previas,
        [idFoto]: {
          archivo,
          vista: URL.createObjectURL(archivo),
          latitud: ubicacion?.latitud ?? null,
          longitud: ubicacion?.longitud ?? null,
          precision: ubicacion?.precision ?? null
        }
      };
    });
  };

  const enviar = async () => {
    if (!puedeEnviar || !ubicacion || candado.current) return;

    candado.current = true;
    setEnviando(true);
    setErrorEnvio(null);

    try {
      const cuerpo = new FormData();

      for (const f of FOTOS) {
        const tomada = fotos[f.id]!;

        cuerpo.append(f.id, tomada.archivo);

        if (tomada.latitud !== null && tomada.longitud !== null) {
          cuerpo.append(`lat_${f.id}`, String(tomada.latitud));
          cuerpo.append(`lon_${f.id}`, String(tomada.longitud));
        }
        if (tomada.precision !== null) {
          cuerpo.append(`precision_${f.id}`, String(tomada.precision));
        }
      }

      cuerpo.append("latitud", String(ubicacion.latitud));
      cuerpo.append("longitud", String(ubicacion.longitud));
      cuerpo.append("precision_m", String(ubicacion.precision));
      cuerpo.append("atiende_titular", atiendeTitular === "si" ? "true" : "false");

      if (nombreRecibe.trim()) cuerpo.append("nombre_recibe", nombreRecibe.trim());
      if (motivo.trim()) cuerpo.append("motivo", motivo.trim());

      await registrarEntrega(credito.id, cuerpo);

      navigate(`/creditos/${credito.id}`, { replace: true });
    } catch (e) {
      setErrorEnvio(mensajeDeError(e, "No se pudo registrar la entrega."));
    } finally {
      candado.current = false;
      setEnviando(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl">
      <Breadcrumb items={migas} />

      <header className="mb-5">
        <h1 className="text-2xl font-semibold text-slate-900">
          Entregar crédito {credito.numero_credito}
        </h1>
        <p className="mt-1 text-slate-500">{cliente.nombre}</p>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <p className="text-sm text-slate-500">Se entrega al cliente</p>
        <p className="text-3xl font-semibold text-slate-900 tabular-nums">
          {formatearMoneda(credito.monto_entregar)}
        </p>
        <p className="mt-1 text-sm text-slate-500 tabular-nums">
          {credito.plazo} semanas de {formatearMoneda(credito.pago_fijo)}
        </p>
      </section>

      <EstadoGps
        estado={estado}
        precision={ubicacion?.precision ?? null}
        distancia={distancia}
        hayReferencia={!!referencia}
        onReintentar={reintentar}
      />

      <section className="mt-4 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-1 text-base font-bold text-slate-900">Evidencia</h2>
        <p className="mb-4 text-sm text-slate-500">
          Las tres fotos son obligatorias. Cada una guarda dónde y cuándo se tomó.
        </p>

        <div className="flex flex-col gap-4">
          {FOTOS.map((f) => (
            <CapturaFoto
              key={f.id}
              etiqueta={f.etiqueta}
              ayuda={f.ayuda}
              tomada={fotos[f.id]}
              onTomar={(archivo) => tomarFoto(f.id, archivo)}
            />
          ))}
        </div>
      </section>

      <section className="mt-4 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-4 text-base font-bold text-slate-900">Quién recibió</h2>

        <div className="flex flex-col gap-4">
          <Select
            label="¿Atiende la titular?"
            value={atiendeTitular}
            onChange={(e) => setAtiendeTitular(e.target.value)}
            opciones={[
              { valor: "si", etiqueta: "Sí, la titular" },
              { valor: "no", etiqueta: "No, recibió alguien más" }
            ]}
          />

          {atiendeTitular === "no" && (
            <Input
              label="Nombre de quien recibió"
              required
              value={nombreRecibe}
              onChange={(e) => setNombreRecibe(e.target.value)}
            />
          )}

          <Textarea
            label="Observaciones"
            rows={2}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
        </div>
      </section>

      {errorEnvio && (
        <div className="mt-4">
          <Alert variant="error">{errorEnvio}</Alert>
        </div>
      )}

      <div className="sticky bottom-0 mt-5 bg-slate-50 py-4">
        <Button className="w-full" disabled={!puedeEnviar} onClick={enviar} loading={enviando}>
          {enviando ? "Registrando…" : "Registrar entrega"}
        </Button>

        {!puedeEnviar && !enviando && (
          <p className="mt-2 text-center text-sm text-slate-500">
            {!ubicacion
              ? "Falta la ubicación."
              : !dentroDelRadio
                ? `Estás a ${distancia} m del domicilio. El máximo son ${RADIO_ENTREGA_M} m.`
                : !completas
                  ? "Faltan fotos."
                  : "Falta el nombre de quien recibió."}
          </p>
        )}
      </div>
    </div>
  );
}

/*  Estado del GPS. Es lo primero que la promotora necesita ver: si no
    hay señal o negó el permiso, no va a poder entregar y más vale que
    lo sepa antes de tomar las fotos.  */
function EstadoGps({
  estado,
  precision,
  distancia,
  hayReferencia,
  onReintentar
}: {
  estado: string;
  precision: number | null;
  distancia: number | null;
  hayReferencia: boolean;
  onReintentar: () => void;
}) {
  if (estado === "negado" || estado === "no_soportado" || estado === "sin_senal") {
    const textos: Record<string, string> = {
      negado:
        "Diste permiso negado a la ubicación. Actívalo en los ajustes del navegador y vuelve a intentar.",
      sin_senal: "No se pudo leer el GPS. Sal a cielo abierto y vuelve a intentar.",
      no_soportado: "Este aparato o este navegador no entrega ubicación."
    };

    return (
      <div className="mt-4">
        <Alert variant="error" title="Sin ubicación no se puede entregar">
          {textos[estado]}
          <div className="mt-3">
            <Button size="sm" variant="secondary" onClick={onReintentar}>
              <RefreshCw size={16} aria-hidden="true" />
              Reintentar
            </Button>
          </div>
        </Alert>
      </div>
    );
  }

  if (estado === "buscando") {
    return (
      <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
        <Spinner size="sm" label={null} />
        Buscando tu ubicación…
      </div>
    );
  }

  const lejos = distancia !== null && distancia > RADIO_ENTREGA_M;

  return (
    <div
      className={`mt-4 rounded-xl border p-4 ${
        lejos ? "border-red-200 bg-red-50" : "border-green-200 bg-green-50"
      }`}
    >
      <div className="flex items-start gap-3">
        <MapPin
          size={18}
          aria-hidden="true"
          className={`mt-0.5 shrink-0 ${lejos ? "text-red-700" : "text-green-700"}`}
        />
        <div className="min-w-0 text-sm">
          {!hayReferencia ? (
            <p className="font-medium text-slate-900">
              Este domicilio no tiene ubicación registrada: se va a guardar con esta
              entrega.
            </p>
          ) : lejos ? (
            <p className="font-medium text-red-900">
              Estás a {distancia} m del domicilio. El máximo son {RADIO_ENTREGA_M} m.
            </p>
          ) : (
            <p className="font-medium text-green-900">
              Estás a {distancia} m del domicilio.
            </p>
          )}

          {precision !== null && (
            <p className="mt-0.5 text-slate-600 tabular-nums">
              Precisión del GPS: ±{precision} m
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function CapturaFoto({
  etiqueta,
  ayuda,
  tomada,
  onTomar
}: {
  etiqueta: string;
  ayuda: string;
  tomada?: FotoTomada;
  onTomar: (archivo: File | undefined) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-4 rounded-lg border border-slate-200 p-3 hover:bg-slate-50">
      {tomada ? (
        <img
          src={tomada.vista}
          alt=""
          className="size-16 shrink-0 rounded object-cover"
        />
      ) : (
        <span className="flex size-16 shrink-0 items-center justify-center rounded bg-slate-100 text-slate-400">
          <Camera size={22} aria-hidden="true" />
        </span>
      )}

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 font-medium text-slate-900">
          {etiqueta}
          {tomada && <Check size={16} className="text-green-700" aria-hidden="true" />}
        </span>
        <span className="block text-sm text-slate-500">
          {tomada ? "Toca para volver a tomarla" : ayuda}
        </span>
      </span>

      {/*  capture="environment" abre la cámara trasera directo en el
          celular, sin pasar por la galería.  */}
      <input
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => onTomar(e.target.files?.[0])}
      />
    </label>
  );
}