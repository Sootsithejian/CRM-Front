import { useState } from "react";

import { Link, useParams } from "react-router-dom";

import { ArrowDown, ArrowUp, Printer } from "lucide-react";

import { Alert, Breadcrumb, Button, Spinner } from "../../../shared/ui";

import {
  formatearFechaSolo,
  formatearMoneda,
  semanaDelAnio,
} from "../../../shared/lib/formato";

import { GraficaSemanas } from "../../pagos/components/GraficasSemanas";
import { etiquetaTipoPago } from "../../pagos/types";
import { useEstadoCuenta } from "../../pagos/hooks/useEstadoCuenta";
import { useCreditoDetalle } from "../hooks/useCreditoDetalle";

/*  Histórico de crédito: la hoja que se imprime y se firma.

    Replica el formato del sistema anterior, que es el que la gente de
    la oficina lee desde hace años: renglones con viñetas y los datos
    en línea, no una cuadrícula. Se intentó un formato de documento más
    moderno y el negocio pidió volver a este.

    Dos cosas sí se quedaron del rediseño, porque son peticiones
    posteriores: los pagos cancelados no se listan (se despliegan con un
    botón) y los pagos que quedaron cortos se marcan.
*/

const ETIQUETAS_TIPO: Record<string, string> = {
  NUEVO: "Nuevo",
  RENOVACION_CON_SALDO: "Renovación con saldo",
  RENOVACION_SIN_SALDO: "Renovación sin saldo",
  REFINANCIAMIENTO: "Refinanciamiento",
};

function domicilioEnUnaLinea(d: any): string {
  if (!d) return "—";

  const texto = [
    [d.calle, d.numero_ext].filter(Boolean).join(" "),
    d.numero_int,
    d.colonia,
  ]
    .filter(Boolean)
    .join(" ");

  return texto || "—";
}

export function HistoricoCreditoPage() {
  const { id } = useParams<{ id: string }>();
  const idNumerico = Number(id);

  const { detalle, cargando, error } = useCreditoDetalle(idNumerico);
  const estadoCuenta = useEstadoCuenta(Number.isNaN(idNumerico) ? null : idNumerico);

  const migas = [
    { label: "Créditos", ruta: "/creditos" },
    {
      label: detalle ? `Crédito ${detalle.credito.numero_credito}` : "Crédito",
      ruta: detalle ? `/creditos/${detalle.credito.id}` : undefined,
    },
    { label: "Histórico" },
  ];

  if (cargando || estadoCuenta.cargando) {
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
        <Alert variant="error" title="No se pudo abrir el histórico">
          {error ?? "Error desconocido."}
        </Alert>
      </>
    );
  }

  const { credito, cliente, avales } = detalle;
  const datos = estadoCuenta.datos;
  const estado = datos?.estado_cuenta ?? null;

  const aval1 = avales.find((a: any) => a.orden === 1) ?? null;
  const aval2 = avales.find((a: any) => a.orden === 2) ?? null;

  const saldoRenovacion =
    credito.liquidado && estado && estado.saldo > 0 ? estado.saldo : null;

  return (
    <div className="mx-auto max-w-5xl text-sm print:text-base">
      <div className="print:hidden">
        <Breadcrumb items={migas} />
      </div>

      {/* ---- Encabezado ---- */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-bold tracking-wide text-navy-800 uppercase">
            CrediMil Servicios
          </p>
          <h1 className="text-xl font-semibold text-slate-900">Histórico de crédito</h1>
        </div>

        <div className="text-right">
          {datos?.credito.promotora && (
            <p className="font-semibold text-slate-900">
              Promotor:{" "}
              {datos.credito.promotora.nombre ?? datos.credito.promotora.usuario}
            </p>
          )}

          <div className="mt-2 flex justify-end gap-2 print:hidden">
            <Link to={`/creditos/${credito.id}`}>
              <Button size="sm" variant="secondary">
                Ver detalle
              </Button>
            </Link>
            <Button size="sm" variant="secondary" onClick={() => window.print()}>
              <Printer size={16} aria-hidden="true" />
              Imprimir
            </Button>
          </div>
        </div>
      </header>

      {/* ---- CURP y participaciones ---- */}
      <p className="mt-3 text-slate-600">
        <Etiqueta>CURP:</Etiqueta> <span className="font-mono">{cliente.curp}</span>
        {datos && (
          <>
            {"  "}
            <Etiqueta>Participación vigente como cliente:</Etiqueta>{" "}
            {datos.credito.participacion_cliente}
            {"  "}
            <Etiqueta>Participación vigente como aval:</Etiqueta>{" "}
            {datos.credito.participacion_aval}
          </>
        )}
      </p>

      {!estado ? (
        <div className="mt-4">
          <Alert variant="warning">
            El crédito todavía no se entrega: el calendario de pagos empieza con la
            entrega.
          </Alert>
        </div>
      ) : (
        <>
          {/* ---- La línea de las tres cifras ---- */}
          <p className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-1 text-base font-bold text-slate-900">
            <span>SALDO ACTUAL: {formatearMoneda(estado.saldo)}</span>

            <span className="inline-flex items-center gap-1">
              CANTIDAD ABONADA:
              <ArrowUp size={16} className="text-green-700" aria-hidden="true" />
              {formatearMoneda(estado.abonado)}
            </span>

            <span className="inline-flex items-center gap-1">
              ATRASO:
              <ArrowDown
                size={16}
                className={estado.atraso > 0 ? "text-accent-600" : "text-slate-400"}
                aria-hidden="true"
              />
              <span className={estado.atraso > 0 ? "text-accent-700" : undefined}>
                {formatearMoneda(estado.atraso)}
              </span>
            </span>
          </p>

          <Regla />

          {/* ---- Datos del crédito ---- */}
          <Linea>
            <Dato label="Crédito">{credito.numero_credito}</Dato>
            <Dato label="Número de Cliente">
              {cliente.numero_cliente} {cliente.nombre}
            </Dato>
            <Dato label="Zona">
              {credito.zona} Sector: {credito.sector}
            </Dato>
            <Dato label="Plazo">
              {credito.plazo} semanas de {formatearMoneda(credito.pago_fijo)}
            </Dato>
          </Linea>

          <Linea>
            <Dato label="Monto del crédito">{formatearMoneda(credito.monto)}</Dato>
            <Dato label="Fecha de alta">{formatearFechaSolo(credito.fecha_alta)}</Dato>
            <Dato label="Tipo">{ETIQUETAS_TIPO[credito.tipo] ?? credito.tipo}</Dato>
            <Dato label="Empleado">{credito.es_empleado ? "SI" : "NO"}</Dato>
            <Dato label="Penalizado">{credito.penalizado ? "SI" : "NO"}</Dato>
            <Dato label="Liquidado">{credito.liquidado ? "SI" : "NO"}</Dato>
          </Linea>

          {credito.apoyo_economico && (
            <Linea>
              <Dato label="Apoyo económico">sí</Dato>
              <Dato label="Beneficiario">{credito.beneficiario ?? "—"}</Dato>
              {credito.tel_beneficiario && (
                <Dato label="Teléfono">{credito.tel_beneficiario}</Dato>
              )}
            </Linea>
          )}

          <Regla />

          <Linea>
            <Dato label="Domicilio del cliente">
              {domicilioEnUnaLinea(cliente.domicilio)}
            </Dato>
            <Dato label="Teléfonos">{cliente.telefono ?? "—"}</Dato>
          </Linea>

          <Regla />

          {/* ---- Avales. Van los dos aunque el segundo esté vacío:
                   así es la hoja del sistema anterior.  ---- */}
          <Linea>
            <Dato label="Aval">{aval1?.nombre ?? ""}</Dato>
            <Dato label="Relación o parentesco">{aval1?.parentesco ?? ""}</Dato>
          </Linea>
          <Linea>
            <Dato label="Domicilio del aval">
              {aval1 ? domicilioEnUnaLinea(aval1.domicilio) : ""}
            </Dato>
            <Dato label="Tels aval">{aval1?.telefono ?? ""}</Dato>
          </Linea>

          <div className="mt-3">
            <Linea>
              <Dato label="Aval 2">{aval2?.nombre ?? ""}</Dato>
              <Dato label="Relación o parentesco">{aval2?.parentesco ?? ""}</Dato>
            </Linea>
            <Linea>
              <Dato label="Domicilio del aval 2">
                {aval2 ? domicilioEnUnaLinea(aval2.domicilio) : ""}
              </Dato>
              <Dato label="Tel aval 2">{aval2?.telefono ?? ""}</Dato>
            </Linea>
          </div>

          <Regla />

          {/* ---- Gráfica ---- */}
          <div className="mt-4 break-inside-avoid">
            <GraficaSemanas semanas={datos!.semanas} pagoFijo={estado.pago_fijo} />
          </div>

          {/* ---- Movimientos ---- */}
          <div className="mt-6">
            <Movimientos
              pagos={datos!.pagos}
              tarifa={Number(credito.pago_fijo)}
              saldoRenovacion={saldoRenovacion}
            />
          </div>
        </>
      )}

      {/* ---- Firmas ---- */}
      <div className="mt-12 grid grid-cols-3 gap-10 break-inside-avoid">
        {["Firma del cliente", "Firma del gerente", "Fecha de visita"].map((c) => (
          <div key={c}>
            <div className="h-16 border border-slate-300" />
            <p className="mt-1.5 text-xs tracking-wide text-slate-600 uppercase">{c}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- piezas ---------- */

function Etiqueta({ children }: { children: React.ReactNode }) {
  return <span className="text-slate-500">{children}</span>;
}

function Regla() {
  return <hr className="mt-3 border-slate-200" />;
}

/*  Un renglón de datos con viñetas, como la hoja del sistema anterior.
    flex-wrap para que en celular se parta por campo en vez de cortar un
    dato a la mitad.  */
function Linea({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-2 flex flex-wrap items-baseline gap-x-5 gap-y-1">{children}</div>
  );
}

function Dato({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-baseline gap-1.5">
      <span className="text-primary-500" aria-hidden="true">
        ●
      </span>
      <span className="text-slate-500">{label}:</span>
      <span className="font-semibold text-slate-900">{children}</span>
    </span>
  );
}

/*  Tabla de movimientos, con las mismas columnas que el sistema
    anterior. Los cancelados no se listan por defecto pero se pueden
    desplegar; al imprimir nunca salen, porque arranca cerrado.  */
function Movimientos({
  pagos,
  tarifa,
  saldoRenovacion,
}: {
  pagos: any[];
  tarifa: number;
  saldoRenovacion: number | null;
}) {
  const [verCancelados, setVerCancelados] = useState(false);

  const vigentes = pagos.filter((p) => !p.cancelado);
  const cancelados = pagos.length - vigentes.length;
  const visibles = verCancelados ? pagos : vigentes;

  const totalAbonado = vigentes.reduce((s, p) => s + Number(p.monto), 0);

  const balanceFinal =
    saldoRenovacion !== null
      ? 0
      : vigentes.length
        ? (vigentes[vigentes.length - 1].balance ?? 0)
        : 0;

  /*  Corto es abonar menos de lo que tocaba ESA semana, no menos que la
      tarifa: quien debe $300 de una tarifa de $650 y paga $300 liquidó
      bien. Una bonificación tampoco es un pago corto, es un descuento.  */
  function faltante(p: any): number {
    if (p.cancelado || p.tipo === "BON") return 0;
    const balanceAntes = Number(p.balance ?? 0) + Number(p.monto);
    const esperado = Math.min(tarifa, balanceAntes);
    const diferencia = esperado - Number(p.monto);
    return diferencia > 0.005 ? diferencia : 0;
  }

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-slate-300 text-left text-slate-600">
              <Th>#</Th>
              <Th>Semana</Th>
              <Th>Fecha</Th>
              <Th>Usuario</Th>
              <Th>Tarifa</Th>
              <Th>Pagado</Th>
              <Th>Balance</Th>
              <Th>Tipo</Th>
            </tr>
          </thead>

          <tbody>
            {visibles.map((p, i) => {
              const falta = faltante(p);

              return (
                <tr
                  key={p.id}
                  className={`border-b border-slate-100 ${p.cancelado ? "text-slate-400" : "text-slate-700"}`}
                >
                  <Td>{i + 1}</Td>
                  <Td>{semanaDelAnio(p.fecha)}</Td>
                  <Td>{formatearFechaSolo(p.fecha)}</Td>
                  <Td>{p.usuario}</Td>
                  <Td>{formatearMoneda(tarifa)}</Td>
                  <Td>
                    <span
                      className={
                        p.cancelado
                          ? "line-through"
                          : falta > 0
                            ? "font-semibold text-amber-700"
                            : "text-slate-900"
                      }
                    >
                      {formatearMoneda(p.monto)}
                    </span>
                    {falta > 0 && (
                      <span className="block text-xs text-amber-700">
                        faltaron {formatearMoneda(falta)}
                      </span>
                    )}
                    {Number(p.multa) > 0 && (
                      <span className="block text-xs text-slate-500">
                        multa {formatearMoneda(p.multa)}
                      </span>
                    )}
                  </Td>
                  <Td>{p.cancelado ? "—" : formatearMoneda(p.balance ?? 0)}</Td>
                  <Td>
                    {p.cancelado
                      ? "Cancelado"
                      : p.tipo === "BON"
                        ? "Bonificación"
                        : falta > 0
                          ? "Incompleto"
                          : etiquetaTipoPago(p.tipo)}
                  </Td>
                </tr>
              );
            })}

            {saldoRenovacion !== null && (
              <tr className="border-b border-slate-100 text-slate-700">
                <Td />
                <Td />
                <Td />
                <Td>Saldo que pasó a la renovación</Td>
                <Td />
                <Td />
                <Td>{formatearMoneda(saldoRenovacion)}</Td>
                <Td />
              </tr>
            )}

            {/* TOTAL: verde lo abonado, rojo el balance, como en el viejo. */}
            <tr className="font-bold">
              <Td />
              <Td />
              <Td />
              <Td />
              <Td className="text-slate-600">TOTAL</Td>
              <Td className="text-green-700">{formatearMoneda(totalAbonado)}</Td>
              <Td className="text-accent-700">{formatearMoneda(balanceFinal)}</Td>
              <Td />
            </tr>
          </tbody>
        </table>
      </div>

      {cancelados > 0 && (
        <button
          type="button"
          onClick={() => setVerCancelados((v) => !v)}
          className="mt-3 text-sm font-medium text-primary-700 hover:text-primary-800 print:hidden"
        >
          {verCancelados
            ? "Ocultar pagos cancelados"
            : `Ver ${cancelados} ${cancelados === 1 ? "pago cancelado" : "pagos cancelados"}`}
        </button>
      )}
    </div>
  );
}

function Th({ children }: { children?: React.ReactNode }) {
  return <th className="px-3 py-2 font-semibold">{children}</th>;
}

function Td({
  children,
  className = "",
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return <td className={`px-3 py-2 tabular-nums ${className}`}>{children}</td>;
}