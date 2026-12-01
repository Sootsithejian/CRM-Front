import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatearFechaSolo, formatearMoneda } from "../../../shared/lib/formato";
import type { SemanaEstado } from "../types";

/*  Abonos semana por semana, como la gráfica del sistema viejo.
*/
export function GraficaSemanas({
  semanas,
  pagoFijo,
}: {
  semanas: SemanaEstado[];
  pagoFijo: number;
}) {
  if (semanas.length === 0) return null;

  const datos = semanas.map((s) => ({
    semana: s.semana,
    abonado: s.abonado_semana,
    corte: s.fecha_corte,
    etiqueta: formatearFechaSolo(s.fecha_corte, "corta"),
  }));

  return (
    <figure className="mb-5">
      <figcaption className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">Abonado por semana</h3>
        <span className="text-xs text-slate-500 tabular-nums">
          Cuota {formatearMoneda(pagoFijo)}
        </span>
      </figcaption>

      <div className="h-60 w-full print:h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={datos}
            margin={{ top: 4, right: 4, bottom: 8, left: 0 }}
            barCategoryGap="20%"
          >
            <CartesianGrid vertical={false} stroke="#e2e8f0" />

            <XAxis
              dataKey="etiqueta"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#64748b", fontSize: 10 }}
              angle={-45}
              textAnchor="end"
              height={60}
              interval="preserveStartEnd"
            />

            <YAxis
              width={60}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#64748b", fontSize: 11 }}
              tickFormatter={(v: number) => `$${v.toLocaleString("es-MX")}`}
            />

            <ReferenceLine
              y={pagoFijo}
              stroke="#94a3b8"
              strokeDasharray="4 4"
              ifOverflow="extendDomain"
            />

            <Tooltip
              cursor={{ fill: "#f1f5f9" }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;

                const d = payload[0].payload as (typeof datos)[number];

                return (
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-md">
                    <p className="font-semibold text-slate-900">Semana {d.semana}</p>
                    <p className="tabular-nums text-slate-600">
                      {formatearMoneda(d.abonado)}
                    </p>
                    <p className="text-xs text-slate-500">
                      Corte {formatearFechaSolo(d.corte, "corta")}
                    </p>
                  </div>
                );
              }}
            />

            <Bar
              dataKey="abonado"
              className="fill-primary-600"
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}