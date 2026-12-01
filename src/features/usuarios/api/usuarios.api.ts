import { api } from "../../../shared/api/client";
import type { ConteoUsuarios, FiltrosUsuarios, UsuarioDetalle, UsuarioInput, UsuarioListado } from "../types";

export async function listarUsuarios(
    filtros: FiltrosUsuarios = {}
): Promise<UsuarioListado[]> {
    const { data } = await api.get<{ usuarios: UsuarioListado[] }> ("/usuarios", {
        params: filtros,
    });
    return  data.usuarios;
}

export async function contarUsuarios(
    filtros: Pick<FiltrosUsuarios, "estatus" | "zona"> = {}
): Promise<ConteoUsuarios> {
    const {data} = await api.get<ConteoUsuarios>("/usuarios/conteo", {
        params: filtros
    });
    return data;
}

export async function crearUsuario(payload: UsuarioInput): Promise <UsuarioDetalle> {
    const { data } = await api.post<{ usuario: UsuarioDetalle}>("/usuarios", payload);
    return data.usuario;
}

export async function obtenerUsuario(id: number): Promise<UsuarioDetalle> {
    const { data } = await api.get<{ usuario: UsuarioDetalle}>(`/usuarios/${id}`);
    return data.usuario
}

export async function editarUsuario(id: number, payload: Partial<UsuarioInput>): Promise <UsuarioDetalle> {
    const { data } = await api.patch<{ usuario: UsuarioDetalle}>(`/usuarios/${id}`, payload);
    return data.usuario;
}

export async function darBajaUsuario(id: number, motivo_baja: string): Promise<void> {
    await api.patch(`/usuarios/${id}/baja`, { motivo_baja });
}