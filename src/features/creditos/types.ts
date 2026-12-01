import type { PersonaInput } from "../clientes/types";

export type Dictamen = 
| "PENDIENTE"
| "PREAPROBADA"
| "APROBADA"
| "RECHAZADA"
| "CANCELADA";

export interface PlazoDisponible {
    plazo: number;
    productos: number;
    monto_min: string;
    monto_max: string;
}

export interface ProductoCredito {
    id: number;
    plazo: number;
    monto: string;
    pago_fijo: string;
}

export interface Cotizacion {
    producto: {
        id:number;
        plazo: number;
        monto: number;
        pago_fijo: number;
    };
    desglose: {
        monto: number;
        gastos_admin: number;
        servicios_funerarios: number;
        saldo_anterior: number;
        pago_adelantado: number;
        monto_entregar: number;
        total_a_pagar: number;
        pago_semanal: number;
        plazo: number;
    };
}

export interface SolicitudListado {
    id: number;
    folio: number;
    dictamen: Dictamen;
    tipo: string;
    monto: string;
    plazo: number;
    pago_fijo: string;
    monto_entregar: string;
    zona: string | null;
    sector: string | null;
    fecha_captura: string;
    usuario_captura: string;
    id_cliente: number;
    numero_cliente: number;
    nombre: string;
    curp: string | null;
    telefono: string | null;
    total_avales: number;
}

export interface RespuestaSolicitudes {
    total: number;
    pagina: number;
    limite: number;
    paginas: number;
    solicitudes: SolicitudListado[];
}

export interface FiltrosSolicitudes {
     search?: string;
     dictamen?: string;
     zona?: string;
     sector?: string;
     pagina?: number;
     limite?: number;
}

export interface AvalInput {
    curp: string;
    nombre: string;
    telefono?: string;
    ocupacion?: string;
    parentesco?: string;
}

export interface EmpleoInput {
    nombre_empresa: string;
    puesto?: string;
    antiguedad?: string;
    horario?: string;
    calle?: string;
    numero_ext?: string;
    colonia?: string;
    telefono?: string;
    celular?: string;
}

export interface ReferenciaInput {
    nombre: string;
    parentesco?: string;
    calle?: string;
    numero_ext?: string;
    colonia?: string;
    telefono?: string;
    celular?: string;
    horario?: string;
}

export interface SolicitudInput {
    id_cliente: number;
    id_producto: number;
    tipo?: string;
    incluye_servicios_funerarios?: boolean;
    beneficiario?: string;
    tel_beneficiario?: string;
    pago_adelantado?: number;
    id_credito_anterior?: number;
    observaciones?: string;
    avales?: AvalInput[];
    empleos?: EmpleoInput;
    referencias?: ReferenciaInput[];
}

export interface ClienteSolicitud {
    id: number;
    numero_cliente: number;
    nombre: string;
    curp: string | null;
    telefono: string | null;
    zona: string | null;
    sector: string | null;
    tipo_vivienda: string | null;
    direccion: string | null;
    en_lista_negra: boolean;
}

export interface GarantiaInput {
    propietario: "TITULAR" | "AVAL_1" | "AVAL_2";
    orden: number;
    articulo: string;
    marca?: string;
}

export interface DatosCredito {
    tipo: string;
    id_producto: number | null;
    plazo: number | null;
    prorroga: boolean;
    apoyo_economico: boolean;
    beneficiario: string;
    tel_beneficiario: string ;
    pago_adelantado: number;
    multas: number;
    fecha_entrega: string;
    id_credito_anterior: number | null;
    saldo_anterior: number;
    garantias: GarantiaInput[];
}

export interface DatosAval {
    curp: string;
    nombre: string;
    parentesco: string;
    ocupacion: string;
    calle: string;
    numero_ext: string;
    numero_int?: string;
    colonia: string;
    cp: string;
    tipo_vivienda: string;
    telefono: string;
    ciudad: string;
    garantias: { articulo: string; marca?: string}[];
}

export interface BorradorSolicitud {
    cliente: ClienteSolicitud | null;
    credito: DatosCredito;
    aval1: DatosAval | null;
    aval2: DatosAval | null;
    observaciones: string;
    docsTitular: DocumentosPersona;
    docsAval1: DocumentosPersona;
    docsAval2: DocumentosPersona;
}

export interface DomicilioInput {
    calle: string;
    numero_ext?: string;
    numero_int?: string;
    colonia?: string;
    cp?: string;
    municipio?: string;
    estado?: string;
    entre_calles?: string;
    tipo_vivienda?: string;
}
 
export interface ClienteFormInput {
    persona: PersonaInput;
    domicilio: DomicilioInput;
    cliente?: {
        zona?: string;
        sector?: string;
        estatus?: string;
        observaciones?: string;
    };
}

export interface DocumentosPersona {
    ine_frente: File | null;
    ine_reverso: File | null;
    comprobante_domicilio: File | null;
    pagare_anverso: File | null;
    pagare_reverso: File | null;
}

export const DOCS_VACIOS: DocumentosPersona = {
    ine_frente: null,
    ine_reverso: null,
    comprobante_domicilio: null,
    pagare_anverso: null,
    pagare_reverso: null,
}

export interface CreditoListado {
  id: number;
  numero_credito: number;
  id_cliente: number;
  numero_cliente: number;
  nombre: string;
  curp: string | null;
  telefono: string | null;
  monto: string;
  plazo: number;
  pago_fijo: string;
  total_a_pagar: string;
  estatus: string;
  liquidado: boolean;
  fallos: number;
  semanas_adicionales: number;
  zona: string | null;
  sector: string | null;
  fecha_inicio: string;
  total_avales: number;
  entrega_campo: {
    verificada: boolean;
    distancia_m: number | null;
  } | null;

}
 
export interface RespuestaCreditos {
  total: number;
  pagina: number;
  limite: number;
  paginas: number;
  creditos: CreditoListado[];

}
 
export interface FiltrosCreditos {
  search?: string;
  estatus?: string;
  zona?: string;
  sector?: string;
  liquidado?: string;
  pagina?: number;
  limite?: number;

}

export interface CreditoDelCliente {
    id: number;
    numero_credito: number;
    monto: string;
    plazo: number;
    plazo_fijo: string;
    total_a_pagar: string;
    semanas_adicionales: string;
    multas: string;
    estatus: string;
    liquidado: boolean;
    es_empleado: boolean;
    zona: string | null;
    sector: string | null;
    fecha_inicio: string;
    fecha_liquidado: string | null;
    es_renovacion: boolean;
    fallos: number;
       calificacion: "BUENO" | "REGULAR" | "MALO";

    saldo: number;
    abonado: number;
    semana_actual: number | null;
    al_corriente: boolean | null;
    /** Entregado y no liquidado: es lo único que se puede renovar. */
    renovable: boolean;
}

export interface CreditoAvalado extends CreditoDelCliente {
    parentesco: string | null;
    id_cliente: number;
    numero_cliente: number;
    nombre_cliente: string;
}

export interface CreditosDelCliente {
    id_cliente: number;
    creditos: CreditoDelCliente[];
    como_aval: CreditoAvalado[];
    participacion_cliente: number;
    participacion_aval: number;
}

export interface DomicilioDetalle {
    id: number;
    tipo?: string;
    calle: string;
    numero_ext: string | null;
    numero_int: string | null;
    colonia: string | null;
    cp: string | null;
    municipio: string | null;
    estado: string | null;
    entre_calles: string | null;
    tipo_vivienda: string | null;
}

export interface AvalSolicitud {
    orden: number;
    parentesco: string | null;
    ciudad: string | null;
    ocupacion: string | null;
    telefono: string | null;
    id_persona: number;
    curp: string;
    nombre: string;
    tel_principal: string | null;
    en_lista_negra: boolean;
    domicilio: DomicilioDetalle | null;
}

export interface GarantiaSolicitud {
    id: number;
    propietario: string;
    orden: number;
    articulo: string;
    marca: string | null;
}

export interface DocumentoSolicitud {
    id: number;
    propietario: string;
    tipo: string;
    nombre_original: string | null;
    mime: string | null;
    tamano: number | null;
    fecha_carga: string;
    usuario_carga: string;
}

export interface SolicitudDetalle {
    solicitud: {
        id: number;
        folio: number;
        dictamen: string;
        tipo: string;
        es_borrador: boolean;
        zona: string | null;
        sector: string | null;
        observaciones: string | null;
        motivo_rechazo: string | null;
        usuario_captura: string;
        fecha_captura: string;
        usuario_preaprueba: string | null;
        fecha_preaprueba: string | null;
        usuario_aprueba: string | null;
        fecha_aprueba: string | null;
    };
    condiciones: {
        id_producto: number;
        monto: string;
        plazo: number;
        pago_fijo: string;
        gastos_admin: string;
        servicios_funerarios: string;
        apoyo_economico: boolean;
        beneficiario: string | null;
        tel_beneficiario: string | null;
        saldo_anterior: string;
        pago_adelantado: string;
        monto_entregar: string;
        total_a_pagar: number;
    };
    cliente: {
        id: number;
        numero_cliente: number;
        zona: string | null;
        sector: string | null;
        estatus: string;
        id_persona: number;
        curp: string;
        nombre: string;
        fecha_nac: string | null;
        sexo: string | null;
        ocupacion: string | null;
        estado_civil: string | null;
        tel_principal: string | null;
        tel_2: string | null;
        email: string | null;
        en_lista_negra: boolean;
        domicilios: DomicilioDetalle[];
    };
    avales: AvalSolicitud[];
    garantias: GarantiaSolicitud[];
    documentos: DocumentoSolicitud[];
   
    credito_anterior: {
        id: number;
        numero_credito: number;
        estatus: string;
        liquidado: boolean;
        fecha_inicio: string;
        saldo_congelado: string;
        saldo_hoy: number;
    } | null;
}

export type TipoFotoEntrega = "FACHADA" | "FIRMA" | "ENTREGA";

export interface EntregaCampo {
    id: number;
    id_credito: number;
    atiende_titular: boolean;
    nombre_recibe: string | null;
    monto_entregado: string;
    multas: string;
    motivo: string | null;
    latitud: string | null;
    longitud: string | null;
    precision_m: number | null;
    distancia_m: number | null;
    verificada: boolean;
    fecha: string;
    usuario: string;
}

export interface DocumentoEntrega {
    id: number;
    tipo: TipoFotoEntrega;
    mime: string;
    tamano: number;
    latitud: string | null;
    longitud: string | null;
    precision_m: number | null;
    fecha_carga: string;
    usuario_carga: string;
}

export interface EvidenciaEntrega {
    credito: {
        id: number;
        numero_credito: number;
        estatus: string;
        monto_entregar: string;
        fecha_inicio: string;
        zona: string | null;
        sector: string | null;
        id_cliente: number;
        numero_cliente: number;
        nombre: string;
    };
    entrega: EntregaCampo | null;
    documentos: DocumentoEntrega[];
}

export interface ContextoCredito {
  credito_anterior: {
    id: number;
    numero_credito: number;
    estatus: string;
    liquidado: boolean;
    saldo: number;
  } | null;
  tipo_sugerido: string;
  tipos_permitidos: string[];
  saldo_anterior: number;
  requiere_pagare: boolean;
}