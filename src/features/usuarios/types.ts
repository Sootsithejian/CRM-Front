export interface UsuarioListado {
    id:number;
    nombre: string | null;
    usuario: string;
    puesto: string | null;
    rol:string;
    id_sucursal:number | null;
    zona: string | null;
    id_sector: string | null;
    estatus: string;
    sueldo: number | null;
    fecha_contratacion: string | null;
    telefono: string | null;
    categoria: string | null;
}

export interface FiltrosUsuarios {
    estatus?:string;
    zona?:string;
    search?:string;
}

export interface ConteoUsuarios {
    total:number;
    activos:number;
    inactivos:number;
}
//Post y patch de usuarios
export interface UsuarioInput {
    nombre: string;
    usuario: string;
    //Solo en el alta,
    password?: string;
    rol: string;
    zona?: string | null;
    id_sector?: string | null;
    puesto?: string | null;
    telefono?: string | null;
    curp?: string | null;
    categoria?: string | null;
    sueldo?: number;
    fecha_contratacion?: string | null;
    estatus?: string;
}

export interface UsuarioDetalle extends UsuarioListado {
    id_sector: string | null;
    curp: string | null;
    ine: string | null;
    calle: string | null;
    numero: string | null;
    colonia: string | null;
    gas: number | null;
    porcentaje: string | null;
    motivo_baja: string | null;
    fecha_bajaempleado: string | null;
    ultimo_login: string | null;

}