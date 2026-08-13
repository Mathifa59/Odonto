"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Download, X } from "lucide-react";

import { tipoImagenLabels } from "@/lib/validations/imagen";
import { Button } from "@/components/ui/button";

export interface ImagenPortal {
  id: string;
  tipo: "radiografia" | "foto" | "documento";
  nombre: string;
  descripcion: string | null;
  url: string;
  creadaEn: string;
}

export function PortalGaleria({ imagenes }: { imagenes: ImagenPortal[] }) {
  const [indiceAbierto, setIndiceAbierto] = useState<number | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm">
        {imagenes.length} archivo{imagenes.length === 1 ? "" : "s"}
      </p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {imagenes.map((img, index) => (
          <button
            key={img.id}
            type="button"
            onClick={() => setIndiceAbierto(index)}
            className="group relative aspect-square overflow-hidden rounded-lg border"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={img.url}
              alt={img.nombre}
              className="size-full object-cover transition-transform group-hover:scale-105"
            />
            <span className="bg-background/80 absolute bottom-1 left-1 rounded px-1.5 py-0.5 text-[10px] font-medium">
              {tipoImagenLabels[img.tipo]}
            </span>
          </button>
        ))}
      </div>

      {indiceAbierto !== null && (
        <div className="bg-background/95 fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 p-4">
          <button
            type="button"
            onClick={() => setIndiceAbierto(null)}
            className="text-foreground absolute top-4 right-4"
            aria-label="Cerrar"
          >
            <X className="size-6" />
          </button>

          {indiceAbierto > 0 && (
            <button
              type="button"
              onClick={() => setIndiceAbierto((i) => (i !== null ? i - 1 : i))}
              className="text-foreground absolute left-4 top-1/2 -translate-y-1/2"
              aria-label="Anterior"
            >
              <ChevronLeft className="size-8" />
            </button>
          )}
          {indiceAbierto < imagenes.length - 1 && (
            <button
              type="button"
              onClick={() => setIndiceAbierto((i) => (i !== null ? i + 1 : i))}
              className="text-foreground absolute right-4 top-1/2 -translate-y-1/2"
              aria-label="Siguiente"
            >
              <ChevronRight className="size-8" />
            </button>
          )}

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imagenes[indiceAbierto].url}
            alt={imagenes[indiceAbierto].nombre}
            className="max-h-[80vh] max-w-[90vw] rounded-lg object-contain"
          />
          <div className="flex items-center gap-3">
            <p className="text-muted-foreground text-sm">
              {imagenes[indiceAbierto].nombre} · {tipoImagenLabels[imagenes[indiceAbierto].tipo]}
            </p>
            <Button asChild size="sm" variant="outline">
              <a href={imagenes[indiceAbierto].url} download={imagenes[indiceAbierto].nombre}>
                <Download />
                Descargar
              </a>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
