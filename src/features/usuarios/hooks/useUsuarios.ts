import { useCallback, useEffect, useState } from "react";
import { mensajeDeError } from "../../../shared/api/client";
import { listarUsuarios } from "../api/usuarios.api";
import type { FiltrosUsuarios, UsuarioListado } from "../types";

export function useUsuarios(filtros: FiltrosUsuarios) {
    const [usuarios, setUsuarios] = useState<UsuarioListado[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const clave = JSON.stringify(filtros);

    const cargar = useCallback(async () => {
        setCargando(true);
        setError(null);

        try {
            setUsuarios(await listarUsuarios(JSON.parse(clave)));
        } catch (e) {
            setError(mensajeDeError(e, "No se pudieron cargar los usuarios."));
        } finally {
            setCargando(false);
        }
    }, [clave]);

    useEffect(() => {
        cargar();
    }, [cargar]);

    return { usuarios, cargando, error, recargar: cargar};

}