import { useCallback, useEffect, useState } from "react";
import { obtenerSolicitud } from "../api/creditos.api";
import type { SolicitudDetalle } from "../types";

export function useSolicitudDetalle(id: number | null) {
    const [detalle, setDetalle] = useState<SolicitudDetalle | null>(null);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const cargar = useCallback(async () => {
        if (id === null || Number.isNaN(id)) {
            setError("Solicitud invalida");
            setCargando(false);
            return;
        }

        setCargando(true);
        setError(null);

        try{
            setDetalle(await obtenerSolicitud(id));
        } catch (e: any) {
            setError(e?.response?.data?.message ?? "No se pudo cargar la solicitud");
            setDetalle(null);
        } finally {
            setCargando(false)
        }
    }, [id]);

    useEffect(() => {
        cargar();
    }, [cargar]);

    return { detalle, cargando, error, recargar: cargar}
}