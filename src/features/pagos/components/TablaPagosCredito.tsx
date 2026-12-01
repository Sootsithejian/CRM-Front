import { Link } from "react-router-dom";

import { Badge, Fila, FilaEnlace, Tabla, Td } from "../../../shared/ui";
import type { ColumnaTabla } from "../../../shared/ui";
import {
  formatearFechaSolo,
  formatearMoneda,
  semanaDelAnio,
} from "../../../shared/lib/formato";

import { etiquetaTipoPago } from "../types";
import type { Pago } from "../types";

/*  Columnas normales: lo que sirve para revisar un pago suelto.  */
const COLUMNAS: ColumnaTabla[] = [
  { titulo: "Fecha" },
  { titulo: "Sem.", alinear: "der" },
  { titulo: "Abono", alinear: "der" },
  { titulo: "Multa", alinear: "der" },
  { titulo: "Forma" },
  { titulo: "Capturó" },
  { titulo: "Estado", oculto: true },
];

/*  Columnas del histórico: las mismas que el sistema viejo, en el mismo
    orden, porque la gente ya está acostumbrada a leerlas así.
    La multa no lleva columna propia: va como nota bajo el abono, que es
    donde no estorba y no se pierde.  */
const COLUMNAS_HISTORICO: ColumnaTabla[] = [
  { titulo: "#", alinear: "der" },
  { titulo: "Semana", alinear: "der" },
  { titulo: "Fecha" },
  { titulo: "Usuario" },
  { titulo: "Tarifa", alinear: "der" },
  { titulo: "Pagado", alinear: "der" },
  { titulo: "Balance", alinear: "der" },
  { titulo: "Tipo" },
  { titulo: "Estado", oculto: true },
];

interface TablaPagosCreditoProps {
  pagos: Pago[];
  /*  Modo histórico: las columnas del sistema viejo más la fila de TOTAL,
      y en orden ascendente para que el balance se lea bajando. Fuera de
      ahí la tabla va del pago más reciente al más antiguo.  */
  historico?: boolean;
  /** Pago semanal del crédito. Solo se usa en el histórico. */
  tarifa?: number | string;
  saldoRenovacion?: number;
}

export function TablaPagosCredito({
  pagos,
  historico = false,
  tarifa,
  saldoRenovacion,
}: TablaPagosCreditoProps) {
  if (pagos.length === 0) {
    return <p className="text-sm text-slate-500">Todavía no hay pagos registrados.</p>;
  }

  const ordenados = historico ? pagos : [...pagos].reverse();

  /*  El total ignora los cancelados: es lo que de verdad entró. El
      balance final sale del último pago vigente, no de restar.  */
  const vigentes = ordenados.filter((p) => !p.cancelado);

   const totalPagado = vigentes.reduce((s, p) => s + Number(p.monto), 0);

  const balanceFinal =
    saldoRenovacion !== undefined
      ? 0
      : vigentes.length
        ? (vigentes[vigentes.length - 1].balance ?? 0)
        : 0;

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200">
      <Tabla
        columnas={historico ? COLUMNAS_HISTORICO : COLUMNAS}
        anchoMinimo={historico ? "min-w-[760px]" : "min-w-[640px]"}
      >
        {ordenados.map((p, i) => (
          <FilaEnlace
            key={p.id}
            to={`/pagos/${p.id}`}
            className={p.cancelado ? "text-slate-500" : "text-slate-700"}
          >
            {historico && <Td numerico className="text-slate-500">{i + 1}</Td>}

            {historico && (
              <Td numerico className="whitespace-nowrap text-slate-600">
                {semanaDelAnio(p.fecha)}
              </Td>
            )}

            <Td className="whitespace-nowrap">
              <Link
                to={`/pagos/${p.id}`}
                className="font-medium text-slate-900 hover:text-primary-700"
              >
                {formatearFechaSolo(p.fecha)}
              </Link>
            </Td>

            {historico && <Td>{p.usuario}</Td>}

            {historico && (
              <Td numerico className="text-slate-500">
                {tarifa !== undefined ? formatearMoneda(tarifa) : "—"}
              </Td>
            )}

            {!historico && <Td numerico>{p.semana}</Td>}

            <Td
              numerico
              className={p.cancelado ? "line-through" : "font-semibold text-slate-900"}
            >
              {formatearMoneda(p.monto)}
              {historico && Number(p.multa) > 0 && (
                <span className="block text-xs font-normal text-slate-500">
                  multa {formatearMoneda(p.multa)}
                </span>
              )}
            </Td>

            {!historico && (
              <Td numerico className={p.cancelado ? "line-through" : ""}>
                {Number(p.multa) > 0 ? formatearMoneda(p.multa) : "—"}
              </Td>
            )}

            {historico && (
              <Td numerico className="text-slate-700">
                {p.balance !== undefined ? formatearMoneda(p.balance) : "—"}
              </Td>
            )}

            <Td>{etiquetaTipoPago(p.tipo)}</Td>

            {!historico && <Td>{p.usuario}</Td>}

            <Td alinear="der">{p.cancelado && <Badge variant="danger">Cancelado</Badge>}</Td>
          </FilaEnlace>
        ))}

        {historico && (
          <Fila className="border-t-2 border-slate-300 bg-slate-50 font-semibold text-slate-900">
            <Td />
            <Td />
            <Td />
            <Td />
            <Td alinear="der">TOTAL</Td>
            <Td numerico>{formatearMoneda(totalPagado)}</Td>
            <Td numerico>{formatearMoneda(balanceFinal)}</Td>
            <Td />
            <Td />
          </Fila>
        )}
                {historico && saldoRenovacion !== undefined && (
          <Fila>
            <Td />
            <Td />
            <Td />
            <Td />
            <Td alinear="der" className="bg-sky-50 text-xs font-semibold tracking-wide text-sky-900 uppercase">
              Saldo por renovación
            </Td>
            <Td numerico className="bg-sky-50 font-semibold text-sky-900">
              {formatearMoneda(saldoRenovacion)}
            </Td>
            <Td />
            <Td />
            <Td />
          </Fila>
        )}
      </Tabla>
    </div>
  );
}