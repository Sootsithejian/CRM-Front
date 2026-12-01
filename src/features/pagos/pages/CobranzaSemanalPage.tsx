import { useRef, useState } from "react";
import { Link } from "react-router-dom";

import { Check, ChevronLeft, ChevronRight } from "lucide-react";

import {
  Alert,
  Badge,
  Breadcrumb,
  Button,
  EncabezadoListado,
  Fila,
  PanelTabla,
  Select,
  Spinner,
  Tabla,
  TablaCargando,
  TablaVacia,
  Td,
} from "../../../shared/ui";
import type { ColumnaTabla } from "../../../shared/ui";

import { mensajeDeError } from "../../../shared/api/client";
import { OPCIONES_FILTRO_SECTOR, OPCIONES_FILTRO_ZONA } from "../../../shared/constants/zonas";
import { ROLES } from "../../../shared/constants/roles";
import { formatearFechaSolo, formatearMoneda, hoyLocal } from "../../../shared/lib/formato";

import { useAuth } from "../../auth/hooks/useAuth";
import { registrarPago } from "../api/pagos.api";
import { useCobranzaSemanal } from "../hooks/useCobranzaSemanal";
import { ROLES_CAPTURA_PAGOS } from "../types";
import type { CreditoCobranza } from "../types";

/*  Cobranza semanal: la pantalla principal de Pagos.

    Una promotora, un sector, una semana de miércoles a martes. El check
    de cada fila captura la cuota de un clic; si el cliente pagó otra
    cantidad, se va a la captura manual.

    El backend no tiene idempotencia: dos POST iguales son dos pagos y
    solo el administrador los cancela. Por eso cada fila lleva candado
    con ref, que se cierra antes de que React repinte el botón.
*/

const DIA_MARTES = 2;

/** Suma días a una fecha "AAAA-MM-DD" sin que la zona horaria mueva el día. */
function sumarDiasISO(iso: string, dias: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** Martes de la semana en curso: si hoy es martes, hoy. */
function martesEnCurso(): string {
  const d = new Date(`${hoyLocal()}T00:00:00Z`);
  return sumarDiasISO(hoyLocal(), (DIA_MARTES - d.getUTCDay() + 7) % 7);
}

const COLUMNAS: ColumnaTabla[] = [
  { titulo: "Pagó" },
  { titulo: "Crédito" },
  { titulo: "Cliente" },
  { titulo: "Sem.", alinear: "der" },
  { titulo: "Cuota", alinear: "der" },
  { titulo: "Cobrado", alinear: "der" },
  { titulo: "Saldo", alinear: "der" },
  { titulo: "Estado" },
];

export function CobranzaSemanalPage() {
  const { sesion } = useAuth();
  const esPromotor = sesion?.rol === ROLES.PROMOTOR;
  const puedeCapturar = !!sesion && ROLES_CAPTURA_PAGOS.includes(sesion.rol);

  /*  El promotor no elige zona ni sector: el backend se los impone. Se
      le mandan los suyos, que llegan en la respuesta, y hasta entonces
      va un valor cualquiera para que la primera llamada salga.  */
  const [zona, setZona] = useState(esPromotor ? "—" : "");
  const [sector, setSector] = useState(esPromotor ? "—" : "");
  const [fechaCorte, setFechaCorte] = useState(martesEnCurso());

  const { datos, cargando, error, recargar } = useCobranzaSemanal({
    zona,
    sector,
    fecha_corte: fechaCorte,
  });

  const [capturando, setCapturando] = useState<number | null>(null);
  const [errorCaptura, setErrorCaptura] = useState<string | null>(null);
  const candado = useRef(false);

  const tope = martesEnCurso();

  const migas = [{ label: "Pagos", ruta: "/pagos" }, { label: "Cobranza semanal" }];

  /*  Un clic = la cuota de la semana, en efectivo y con fecha de hoy,
      que son los defectos del backend.  */
  const cobrarCuota = async (c: CreditoCobranza) => {
    if (candado.current) return;

    candado.current = true;
    setCapturando(c.id);
    setErrorCaptura(null);

    try {
      await registrarPago({ id_credito: c.id, monto: c.cuota });
      await recargar();
    } catch (e) {
      setErrorCaptura(mensajeDeError(e, "No se pudo registrar el pago."));
    } finally {
      candado.current = false;
      setCapturando(null);
    }
  };

  return (
    <>
      <Breadcrumb items={migas} />

      <EncabezadoListado
        titulo="Cobranza semanal"
        total={datos?.totales.creditos ?? null}
      />

      {errorCaptura && (
        <div className="mb-4">
          <Alert variant="error">{errorCaptura}</Alert>
        </div>
      )}

      {datos?.zona_especial && (
        <div className="mb-4">
          <Alert variant="warning" title={`La zona ${datos.zona} es de cobranza`}>
            Sus créditos se muestran, pero no cuentan para la comisión ni para el
            porcentaje de cierre.
          </Alert>
        </div>
      )}

      {datos && (
        <section className="mb-6 rounded-xl border border-slate-200 bg-white p-4 lg:p-5">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-900">
                {datos.promotora
                  ? (datos.promotora.nombre ?? datos.promotora.usuario)
                  : "Sector sin promotora asignada"}
              </h2>
              <p className="text-sm text-slate-500">
                Zona {datos.zona} · Sector {datos.sector}
                {datos.promotora && ` · ${datos.promotora.nivel} ${datos.promotora.porcentaje}%`}
              </p>
            </div>

            <p className="text-sm text-slate-500 tabular-nums">
              {formatearFechaSolo(datos.semana_desde, "corta")} —{" "}
              {formatearFechaSolo(datos.semana_hasta, "corta")}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3 lg:grid-cols-5">
            <Cifra label="Clientes">{datos.totales.clientes}</Cifra>
            <Cifra label="Cobrado" detalle={`${datos.totales.creditos} créditos`}>
              {formatearMoneda(datos.totales.cobrado)}
            </Cifra>
            <Cifra label="Multas">{formatearMoneda(datos.totales.multas)}</Cifra>
            <Cifra label={`Cierre (meta ${datos.totales.meta_cobranza}%)`}>
              <span
                className={datos.totales.cumple_meta ? undefined : "text-red-700"}
              >
                {datos.totales.porcentaje_cobranza}%
              </span>
            </Cifra>
            <Cifra
              label="Comisión"
              detalle={datos.promotora ? `${datos.promotora.porcentaje}% del efectivo cobrado` : undefined}
            >
              {formatearMoneda(datos.totales.comision)}
            </Cifra>
          </dl>

          {!datos.promotora && (
            <p className="mt-4 text-sm text-slate-600">
              Sin promotora activa en esta zona y sector no hay a quién pagarle la
              comisión. Se asigna dando de alta su usuario con esa zona y ese sector.
            </p>
          )}
        </section>
      )}

      <PanelTabla
        filtros={
          <div className="flex flex-wrap items-end gap-3">
            {!esPromotor && (
              <>
                <div className="min-w-[8rem] flex-1">
                  <Select
                    etiquetaOculta
                    compacto
                    label="Zona"
                    placeholder="Elige zona"
                    value={zona}
                    onChange={(e) => setZona(e.target.value)}
                    opciones={OPCIONES_FILTRO_ZONA}
                  />
                </div>
                <div className="min-w-[8rem] flex-1">
                  <Select
                    etiquetaOculta
                    compacto
                    label="Sector"
                    placeholder="Elige sector"
                    value={sector}
                    onChange={(e) => setSector(e.target.value)}
                    opciones={OPCIONES_FILTRO_SECTOR}
                  />
                </div>
              </>
            )}

            {/* Semana: flechas y el martes en medio. No pasa del actual. */}
            <div className="flex items-center gap-2" role="group" aria-label="Semana">
              <Button
                size="sm"
                variant="secondary"
                aria-label="Semana anterior"
                onClick={() => setFechaCorte((f) => sumarDiasISO(f, -7))}
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </Button>

              <span className="min-w-[7.5rem] text-center text-sm font-medium text-slate-900 tabular-nums">
                {formatearFechaSolo(fechaCorte, "corta")}
              </span>

              <Button
                size="sm"
                variant="secondary"
                aria-label="Semana siguiente"
                disabled={fechaCorte >= tope}
                onClick={() => setFechaCorte((f) => sumarDiasISO(f, 7))}
              >
                <ChevronRight size={16} aria-hidden="true" />
              </Button>
            </div>
          </div>
        }
        pie={
          datos && (
             <dl className="flex flex-wrap justify-end gap-x-8 gap-y-2 text-sm">
              <Total label="Saldo de la cartera">
                {formatearMoneda(datos.totales.saldo_total)}
              </Total>
              <Total label="Debería cobrar">
                {formatearMoneda(datos.totales.tarifa_semanal)}
              </Total>
              {/*  Solo cuando hubo: si no, son dos renglones iguales que
                   nadie necesita comparar.  */}
              {datos.totales.bonificado > 0 && (
                <Total label="Bonificado">
                  {formatearMoneda(datos.totales.bonificado)}
                </Total>
              )}
              <Total label={datos.totales.bonificado > 0 ? "Cobró en efectivo" : "Cobró"}>
                {formatearMoneda(datos.totales.efectivo)}
              </Total>
            </dl>
          )
        }
      >
        {cargando ? (
          <TablaCargando />
        ) : error ? (
          <div className="p-4 lg:p-5">
            <Alert variant="error">{error}</Alert>
          </div>
        ) : !datos ? (
          <TablaVacia titulo="Elige zona y sector">
            La cobranza se consulta por sector, porque cada uno tiene su promotora.
          </TablaVacia>
        ) : datos.creditos.length === 0 ? (
          <TablaVacia titulo="Sin créditos vivos">
            Este sector no tiene créditos entregados y sin liquidar en esta semana.
          </TablaVacia>
        ) : (
          <Tabla columnas={COLUMNAS} anchoMinimo="min-w-[880px]">
            {datos.creditos.map((c) => (
              <Fila key={c.id} className={c.pagado ? undefined : "bg-amber-50/40"}>
                <Td>
                  <CeldaCheck
                    credito={c}
                    cerrada={datos.cerrada}
                    puedeCapturar={puedeCapturar}
                    capturando={capturando === c.id}
                    onCobrar={() => cobrarCuota(c)}
                  />
                </Td>

                <Td>
                  <Link
                    to={`/creditos/${c.id}`}
                    className="font-medium text-slate-900 hover:text-primary-700"
                  >
                    {c.numero_credito}
                  </Link>
                </Td>

                <Td className="text-slate-700">
                  <Link
                    to={`/clientes/${c.id_cliente}`}
                    className="hover:text-primary-700"
                  >
                    {c.nombre_cliente}
                  </Link>
                  <span className="ml-2 text-slate-500 tabular-nums">
                    {c.numero_cliente}
                  </span>
                </Td>

                <Td numerico className="text-slate-600">
                  {c.exigible ? `${c.semana}/${c.plazo + c.semanas_adicionales}` : "—"}
                </Td>

                <Td numerico className="text-slate-700">
                  {c.cuota > 0 ? formatearMoneda(c.cuota) : "—"}
                </Td>

                <Td
                  numerico
                  className={c.pagado ? "font-medium text-slate-900" : "text-slate-500"}
                >
                  {c.cobrado_semana > 0 ? formatearMoneda(c.cobrado_semana) : "—"}
                </Td>

                <Td numerico className="text-slate-700">
                  {formatearMoneda(c.saldo)}
                </Td>

                <Td>
                  <Estado credito={c} />
                </Td>
              </Fila>
            ))}
          </Tabla>
        )}
      </PanelTabla>
    </>
  );
}

/*  El check es la captura. Si ya pagó, deja de ser botón: se vuelve una
    marca, porque volver a pulsarlo generaría un pago duplicado.  */
function CeldaCheck({
  credito,
  cerrada,
  puedeCapturar,
  capturando,
  onCobrar,
}: {
  credito: CreditoCobranza;
  cerrada: boolean;
  puedeCapturar: boolean;
  capturando: boolean;
  onCobrar: () => void;
}) {
  if (credito.pagado) {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-slate-600">
        <Check size={16} className="text-green-700" aria-hidden="true" />
        {credito.cuota > 0 ? "Sí" : "No debía"}
      </span>
    );
  }

  if (cerrada) {
    return <span className="text-sm text-slate-500">Semana cerrada</span>;
  }

  if (!puedeCapturar) {
    return <span className="text-sm text-slate-500">No</span>;
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Button size="sm" onClick={onCobrar} disabled={capturando}>
        {capturando ? <Spinner size="sm" label={null} /> : <Check size={16} aria-hidden="true" />}
        Cobrar {formatearMoneda(credito.cuota)}
      </Button>

      {/* Pagó distinto: se captura a mano con el monto real. */}
      <Link
        to={`/pagos/registrar?credito=${credito.numero_credito}`}
        className="text-xs text-primary-700 hover:underline"
      >
        Otro monto
      </Link>
    </div>
  );
}

function Estado({ credito }: { credito: CreditoCobranza }) {
  const fallos =
    credito.fallos > 0 ? (
      <span className="ml-2 text-xs text-slate-500">· {credito.fallos} fallos</span>
    ) : null;

  if (!credito.exigible) {
    return <span className="text-sm text-slate-500">Nueva</span>;
  }

  if (!credito.al_corriente) {
    return (
      <span className="inline-flex items-center">
        <Badge variant="danger">Atrasado</Badge>
        {fallos}
      </span>
    );
  }

  return (
    <span className="text-sm text-slate-500">
      {credito.pagado ? "Cubierta" : "Pendiente"}
      {fallos}
    </span>
  );
}

function Cifra({
  label,
  detalle,
  children,
}: {
  label: string;
  detalle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-semibold text-slate-900 tabular-nums">{children}</dd>
      {detalle && <dd className="text-xs text-slate-500">{detalle}</dd>}
    </div>
  );
}

function Total({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="text-right">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-semibold text-slate-900 tabular-nums">{children}</dd>
    </div>
  );
}