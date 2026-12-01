/*  Tipos del módulo de Pagos. Espejo de pagos.routes.ts del backend.

    Ojo con los montos: los campos que salen directo de la tabla
    (monto, multa de un pago) son Decimal y llegan como string; los que
    calcula el backend (estado de cuenta, sumas) llegan como number.
    Siempre Number() antes de operar.

    Fechas: `fecha` de un pago y las del encabezado del crédito llegan
    como "AAAA-MM-DD"; primer_corte y fecha_fin_estimada del estado de
    cuenta llegan como medianoche UTC. Formatear con formatearFechaSolo.
*/

import { ROLES } from "../../shared/constants/roles";
import type { Rol } from "../../shared/constants/roles";

/** Espejo de POST /pagos en el backend. Cancelar: solo administrador. */
export const ROLES_CAPTURA_PAGOS: Rol[] = [ROLES.ADMINISTRADOR, ROLES.GERENTE_ZONA, ROLES.PROMOTOR];

export const TIPOS_PAGO = ["EFE", "DEP", "TRA", "OFI", "BON"] as const;

export type TipoPago = (typeof TIPOS_PAGO)[number];

export const TIPOS_PAGO_EFECTIVO = ["EFE", "DEP", "TRA", "OFI"] as const;

export function esDineroReal(tipo: string): boolean {
  return (TIPOS_PAGO_EFECTIVO as readonly string[]).includes(tipo);
}



export const ETIQUETA_TIPO_PAGO: Record<TipoPago, string> = {
  EFE: "Efectivo",
  DEP: "Depósito",
  TRA: "Transferencia",
  OFI: "Oficina",
  BON: "Bonificación",
};

export const OPCIONES_TIPO_PAGO = TIPOS_PAGO.map((t) => ({
  valor: t,
  etiqueta: ETIQUETA_TIPO_PAGO[t],
}));

export const OPCIONES_TIPO_PAGO_FILTRO = TIPOS_PAGO.map((t) => ({
  valor: t,
  etiqueta: ETIQUETA_TIPO_PAGO[t],
}));

/** Máximo de multas por crédito (MAX_MULTAS_POR_CREDITO en el backend). */
export const MAX_MULTAS_POR_CREDITO = 4;

export const LARGO_OBSERVACIONES = 500;

export function etiquetaTipoPago(tipo: string): string {
  return ETIQUETA_TIPO_PAGO[tipo as TipoPago] ?? tipo;
}

export interface Pago {
  id: number;
  id_credito: number;
  id_cliente: number;
  monto: string;
  multa: string;
  tipo: string;
  semana: number;
  fecha: string;
  fecha_hora: string;
  zona: string | null;
  sector: string | null;
  usuario: string;
  observaciones: string | null;
  cancelado: boolean;
  fecha_cancelado: string | null;
  usuario_cancelado: string | null;
  motivo_cancelado: string | null;
  id_corte: number | null;
  balance?: number;
}

export interface PagoListado extends Pago {
  numero_credito: number;
  numero_cliente: number;
  nombre_cliente: string;
}

export interface PagoDetalle extends PagoListado {
  corte: { id: number; fecha_corte: string; estatus: string } | null;
}

export interface RespuestaPagos {
  total: number;
  pagina: number;
  limite: number;
  paginas: number;
  suma_monto: number;
  suma_multas: number;
  pagos: PagoListado[];
}

export interface FiltrosPagos {
  fecha_desde?: string;
  fecha_hasta?: string;
  zona?: string;
  sector?: string;
  tipo?: string;
  numero_credito?: string;
  cancelados?: string;
  pagina?: number;
  limite?: number;
}

export interface EstadoCuenta {
  deuda_total: number;
  pago_adelantado: number;
  pagado: number;
  abonado: number;
  saldo: number;
  excedente: number;
  multas_cobradas: number;
  pago_fijo: number;
  plazo: number;
  semanas_adicionales: number;
  semanas_exigibles: number;
  semana_actual: number;
  semanas_cerradas: number;
  primer_corte: string;
  fecha_fin_estimada: string;
  esperado: number;
  atraso: number;
  adelanto: number;
  al_corriente: boolean;
  liquidable: boolean;
  fallos: number;
  calificacion: "BUENO" | "REGULAR" | "MALO";
}

export interface SemanaEstado {
  semana: number;
  fecha_corte: string;
  cerrada: boolean;
  esperado_acumulado: number;
  abonado_semana: number;
  abonado_acumulado: number;
  multas_semana: number;
  balance: number;
  tipo: string | null;
  genero_fallo: boolean | null;
}

export interface EncabezadoCredito {
  id: number;
  numero_credito: number;
  numero_cliente: number;
  nombre_cliente: string;
  estatus: string;
  zona: string | null;
  sector: string | null;
  fecha_inicio: string;
  fecha_liquidado: string | null;
  promotora: {id: number; nombre: string | null; usuario: string} | null;
  participacion_cliente: number;
  participacion_aval: number;
  apoyo_economico: boolean;
  beneficiario: string | null;
  tel_beneficiario: string | null;
}

export interface RespuestaEstadoCuenta {
  credito: EncabezadoCredito;
  estado_cuenta: EstadoCuenta | null;
  semanas: SemanaEstado[];
  pagos: Pago[];
}

export interface PagoInput {
  id_credito: number;
  monto: number;
  multa?: number;
  tipo?: TipoPago;
  fecha?: string;
  observaciones?: string;
}

export interface RespuestaRegistroPago {
  message: string;
  pago: Pago;
  liquidado: boolean;
  excedente: number;
  estado_cuenta: EstadoCuenta;
}

export interface RespuestaCancelacionPago {
  message: string;
  pago: Pago;
  credito_reactivado: boolean;
  advertencia: string | null;
  estado_cuenta: EstadoCuenta;
}

export interface CreditoCobranza {
  id: number;
  numero_credito: number;
  id_cliente: number;
  numero_cliente: number;
  nombre_cliente: string;
  es_empleado: boolean;

  semana: number;
  plazo: number;
  semanas_adicionales: number;
  exigible: boolean;

  pago_fijo: number;
  cuota: number;
  saldo: number;
  esperado: number;
  abonado: number;

  cobrado_semana: number;
  efectivo_semana: number;
  bonificado_semana: number;
  multa_semana: number;

  pagado: boolean;
  al_corriente: boolean;
  fallos: number;

  id_pago_semana: number | null;
  pagos_semana: number;
}

export interface PromotoraCobranza {
  id: number;
  nombre: string | null;
  usuario: string;
  clientes_vivos: number;
  nivel: "BRONCE" | "PLATA" | "ORO" | "PLATINO";
  porcentaje: number;
}

export interface TotalesCobranza {
  clientes: number;
  creditos: number;
  saldo_total: number;
  tarifa_semanal: number;
  cobrado: number;
  efectivo: number;
  bonificado: number;
  multas: number;
  porcentaje_cobranza: number;
  meta_cobranza: number;
  cumple_meta: boolean;
  comision: number;
}

export interface RespuestaCobranza {
  fecha_corte: string;
  semana_desde: string;
  semana_hasta: string;
  cerrada: boolean;
  zona: string;
  sector: string;
  zona_especial: boolean;
  promotora: PromotoraCobranza | null;
  totales: TotalesCobranza;
  creditos: CreditoCobranza[];
}