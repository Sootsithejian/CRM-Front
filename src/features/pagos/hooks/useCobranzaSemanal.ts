import { useCallback, useEffect, useState } from "react";
import { mensajeDeError } from "../../../shared/api/client";
import { obtenerCobranzaSemanal } from "../api/pagos.api";
import type { RespuestaCobranza } from "../types";


export function useCobranzaSemanal(filtros: {
    zona?: string;
    sector?: string;
    fecha_corte?: string
}) {
    const [datos, setDatos] = useState<RespuestaCobranza | null>(null);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const clave = JSON.stringify(filtros);

    const cargar = useCallback(async () => {
        const f = JSON.parse(clave) as typeof filtros;

        if(!f.zona || !f.sector) {
            setDatos(null);
            setError(null);
            setCargando(false);
            return;
        }

        setCargando(true);
        setError(null);

        try {
            setDatos( await obtenerCobranzaSemanal(f));
        } catch (e){
            setError(mensajeDeError(e, "No se pudo cargar la cobranza de la semana"));
            setDatos(null);
        } finally {
            setCargando(false);
        }
    }, [clave]);
    
    useEffect(() => {
        cargar();
    }, [cargar]);

    return { datos, cargando, error, recargar: cargar};
}