import { api } from "../../../shared/api/client";
import type {
  FiltrosPagos,
  PagoDetalle,
  PagoInput,
  RespuestaCancelacionPago,
  RespuestaEstadoCuenta,
  RespuestaPagos,
  RespuestaRegistroPago,
  RespuestaCobranza,
} from "../types";

export async function listarPagos(filtros: FiltrosPagos = {}): Promise<RespuestaPagos> {
  const { data } = await api.get<RespuestaPagos>("/pagos", { params: filtros });
  return data;
}

export async function obtenerPago(id: number): Promise<PagoDetalle> {
  const { data } = await api.get<{ pago: PagoDetalle }>(`/pagos/${id}`);
  return data.pago;
}

export async function registrarPago(payload: PagoInput): Promise<RespuestaRegistroPago> {
  const { data } = await api.post<RespuestaRegistroPago>("/pagos", payload);
  return data;
}

export async function cancelarPago(id: number, motivo: string): Promise<RespuestaCancelacionPago> {
  const { data } = await api.patch<RespuestaCancelacionPago>(`/pagos/${id}/cancelar`, { motivo });
  return data;
}

/** Por id interno, o por número de crédito con por = "numero". */
export async function obtenerEstadoCuenta(
  valor: number,
  por: "id" | "numero" = "id"
): Promise<RespuestaEstadoCuenta> {
  const { data } = await api.get<RespuestaEstadoCuenta>(`/creditos/${valor}/estado-cuenta`, {
    params: por === "numero" ? { por: "numero" } : undefined,
  });
  return data;
}

export async function obtenerCobranzaSemanal(params: {
  zona?: string;
  sector?: string;
  fecha_corte?: string;
}): Promise<RespuestaCobranza> {
  const { data } = await api.get<RespuestaCobranza>("/cobranza-semanal", { params });
  return data;
}

export async function estadoCuentaPorNumero(
  numero: number
): Promise<RespuestaEstadoCuenta> {
  const { data } = await api.get<RespuestaEstadoCuenta>(
    `/creditos/${numero}/estado-cuenta`,
    { params: { por: "numero"} }
  );
  return data;
}

export async function aplicarBonificacion(
  idCredito: number,
  datos: { monto: number; observaciones: string; password: string; acta: File | null }
) {
  const form = new FormData();
  form.append("monto", String(datos.monto));
  form.append("observaciones", datos.observaciones);
  form.append("password", datos.password);
  if (datos.acta) form.append("acta", datos.acta);

  const { data } = await api.post(`/creditos/${idCredito}/bonificacion`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}