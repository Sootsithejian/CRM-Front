import { useEffect, useState } from "react";

import { ImageOff } from "lucide-react";

import { Skeleton } from "../../../shared/ui";

import { descargarFotoEntrega } from "../api/creditos.api";

/*  Una foto de evidencia servida desde una ruta con sesión.

    No se puede usar <img src="/api/..."> directo: el navegador no manda
    el header de autorización al cargar una imagen y la petición vuelve
    401. Se baja con axios como blob y se muestra desde un object URL,
    igual que hacen abrirTarjeton y abrirContrato con los PDFs.

    El object URL se revoca al desmontar. Sin eso cada visita a la
    pantalla deja tres imágenes retenidas en memoria hasta que se
    recargue la página.  */
export function FotoProtegida({ id, alt }: { id: number; alt: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let vivo = true;
    let creada: string | null = null;

    setUrl(null);
    setError(false);

    descargarFotoEntrega(id)
      .then((blob) => {
        // Si ya se desmontó, no se crea el URL y no hay nada que revocar.
        if (!vivo) return;
        creada = URL.createObjectURL(blob);
        setUrl(creada);
      })
      .catch(() => {
        if (vivo) setError(true);
      });

    return () => {
      vivo = false;
      if (creada) URL.revokeObjectURL(creada);
    };
  }, [id]);

  if (error) {
    return (
      <div className="flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-500">
        <ImageOff size={24} aria-hidden="true" />
        <span className="text-xs">No se pudo cargar</span>
      </div>
    );
  }

  if (!url) {
    return <Skeleton className="aspect-[3/4] w-full rounded-lg" />;
  }

  return (
    <button
      type="button"
      onClick={() => window.open(url, "_blank")}
      className="block w-full cursor-zoom-in overflow-hidden rounded-lg border border-slate-200 transition hover:border-primary-500"
      title="Abrir en tamaño completo"
    >
      <img src={url} alt={alt} className="aspect-[3/4] w-full object-cover" />
    </button>
  );
}