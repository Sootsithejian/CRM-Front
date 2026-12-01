import { useRef, useState } from "react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { Search } from "lucide-react";

import {
  Alert,
  Breadcrumb,
  Button,
  CabeceraDetalle,
  DataItem,
  DataList,
  FileInput,
  Input,
  Textarea,
} from "../../../shared/ui";

import { mensajeDeError } from "../../../shared/api/client";
import { formatearMoneda } from "../../../shared/lib/formato";

import { aplicarBonificacion, estadoCuentaPorNumero } from "../api/pagos.api";
import { LARGO_OBSERVACIONES } from "../types";
import type { RespuestaEstadoCuenta } from "../types";

/*  Aplicar una bonificación.

    La bonificación baja el saldo del cliente sin que entre dinero. El
    caso típico es el fallecimiento del titular, donde el seguro de
    servicios funerarios condona la deuda: por eso se puede adjuntar el
    acta.

    Pantalla aparte de la captura de pagos porque no es un cobro: lleva
    documento de respaldo, exige volver a teclear la contraseña y solo
    la puede hacer un administrador. Y porque no se deshace.
*/

const CANTIDAD = /^\d+(\.\d{1,2})?$/;

const esquema = z.object({
  monto: z
    .string()
    .trim()
    .min(1, "Indica el monto a bonificar.")
    .refine((v) => CANTIDAD.test(v), "Escribe una cantidad válida (máximo dos decimales).")
    .refine((v) => Number(v) > 0, "El monto debe ser mayor que cero."),
  observaciones: z
    .string()
    .trim()
    .min(1, "Escribe por qué se otorga la bonificación.")
    .max(LARGO_OBSERVACIONES, `Máximo ${LARGO_OBSERVACIONES} caracteres.`),
  password: z.string().min(1, "Escribe tu contraseña para confirmar."),
});

type FormValues = z.infer<typeof esquema>;

export function AplicarBonificacionPage() {
  const [numero, setNumero] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [datos, setDatos] = useState<RespuestaEstadoCuenta | null>(null);
  const [acta, setActa] = useState<File | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const candado = useRef(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(esquema),
    defaultValues: { monto: "", observaciones: "", password: "" },
  });

  const buscar = async (e: React.FormEvent) => {
    e.preventDefault();

    const n = Number(numero.trim());

    if (!numero.trim() || Number.isNaN(n)) {
      setError("Escribe el número de crédito.");
      return;
    }

    setBuscando(true);
    setError(null);
    setExito(null);
    setDatos(null);

    try {
      setDatos(await estadoCuentaPorNumero(n));
    } catch (e) {
      setError(mensajeDeError(e, "No se encontró ese crédito."));
    } finally {
      setBuscando(false);
    }
  };

  const aplicar = async (v: FormValues) => {
    if (!datos || candado.current) return;

    candado.current = true;
    setEnviando(true);
    setError(null);

    try {
      const r = await aplicarBonificacion(datos.credito.id, {
        monto: Number(v.monto),
        observaciones: v.observaciones,
        password: v.password,
        acta,
      });

      setExito(r.message ?? "Bonificación aplicada.");
      reset();
      setActa(null);

      // Se recarga para que el adeudo mostrado ya sea el de después.
      setDatos(await estadoCuentaPorNumero(datos.credito.numero_credito));
    } catch (e) {
      setError(mensajeDeError(e, "No se pudo aplicar la bonificación."));
    } finally {
      candado.current = false;
      setEnviando(false);
    }
  };

  const estado = datos?.estado_cuenta ?? null;
  const vivo = datos?.credito.estatus === "ENTREGADO" && (estado?.saldo ?? 0) > 0;

  return (
    <>
      <Breadcrumb items={[{ label: "Pagos", ruta: "/pagos" }, { label: "Bonificaciones" }]} />

      <header className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">Aplicar bonificación</h1>
        <p className="mt-1 max-w-prose text-sm text-slate-500">
          Baja el saldo del cliente sin que entre dinero. No cuenta para el corte de
          caja ni para la comisión de la promotora, y no se puede deshacer.
        </p>
      </header>

      <form
        onSubmit={buscar}
        className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-5"
      >
        <div className="min-w-[12rem] flex-1">
          <Input
            label="Número de crédito"
            inputMode="numeric"
            placeholder="Ej. 88369"
            value={numero}
            onChange={(e) => setNumero(e.target.value)}
          />
        </div>
        <Button type="submit" loading={buscando}>
          <Search size={16} aria-hidden="true" />
          Buscar
        </Button>
      </form>

      {error && (
        <div className="mb-4">
          <Alert variant="error" onDismiss={() => setError(null)}>
            {error}
          </Alert>
        </div>
      )}

      {exito && (
        <div className="mb-4">
          <Alert variant="success" title="Listo" onDismiss={() => setExito(null)}>
            {exito}
          </Alert>
        </div>
      )}

      {datos && estado && (
        <>
          <CabeceraDetalle
            titulo={`Crédito ${datos.credito.numero_credito}`}
            contexto={[
              datos.credito.nombre_cliente,
              `Cliente ${datos.credito.numero_cliente}`,
              datos.credito.zona && `Zona ${datos.credito.zona}-${datos.credito.sector}`,
            ]}
          >
            <DataList columnas={2} compacta>
              <DataItem label="Plazo">{estado.plazo} semanas</DataItem>
              <DataItem label="Pago fijo">{formatearMoneda(estado.pago_fijo)}</DataItem>
              <DataItem label="Saldo inicial">
                {formatearMoneda(estado.deuda_total)}
              </DataItem>
              <DataItem label="Total pagado">{formatearMoneda(estado.abonado)}</DataItem>
              <DataItem label="Adeudo actual">{formatearMoneda(estado.saldo)}</DataItem>
            </DataList>
          </CabeceraDetalle>

          {!vivo ? (
            <Alert variant="info" title="Este crédito no admite bonificación">
              Solo se bonifican créditos entregados con saldo pendiente. Estado actual:{" "}
              {datos.credito.estatus}.
            </Alert>
          ) : (
            <form
              onSubmit={(e) => handleSubmit(aplicar)(e)}
              noValidate
              className="rounded-xl border border-slate-200 bg-white p-6 lg:p-8"
            >
              <h2 className="mb-5 text-base font-bold text-slate-900">
                Datos de la bonificación
              </h2>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <Input
                  label="Monto a bonificar"
                  required
                  inputMode="decimal"
                  placeholder="0.00"
                  error={errors.monto?.message}
                  hint={`No puede pasar del adeudo: ${formatearMoneda(estado.saldo)}`}
                  {...register("monto")}
                />

                <FileInput
                  label="Acta de defunción"
                  archivo={acta}
                  onCambiar={setActa}
                />
              </div>

              <div className="mt-5">
                <Textarea
                  label="Observaciones"
                  required
                  rows={3}
                  maxLength={LARGO_OBSERVACIONES}
                  placeholder="Por qué se otorga esta bonificación…"
                  error={errors.observaciones?.message}
                  {...register("observaciones")}
                />
              </div>

              {/*  Re-autenticación. Se pide aunque la sesión esté abierta:
                   esto perdona dinero y no se deshace, así que no basta
                   con que alguien haya dejado la pantalla sin bloquear.  */}
              <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-5">
                <p className="mb-4 max-w-prose text-sm text-amber-900">
                  Esta operación no se puede deshacer y queda registrada con tu usuario.
                  Confirma con tu contraseña.
                </p>

                <div className="max-w-sm">
                  <Input
                    label="Tu contraseña"
                    type="password"
                    required
                    autoComplete="current-password"
                    error={errors.password?.message}
                    {...register("password")}
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <Button type="submit" loading={enviando} disabled={enviando}>
                  Aplicar bonificación
                </Button>
              </div>
            </form>
          )}
        </>
      )}
    </>
  );
}