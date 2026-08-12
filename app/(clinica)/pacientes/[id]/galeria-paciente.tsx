"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Columns2, Download, X } from "lucide-react";

import { crearUrlDescarga } from "./imagenes-actions";
import { tipoImagenLabels } from "@/lib/validations/imagen";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface ImagenGaleria {
  id: string;
  tipo: "radiografia" | "foto" | "documento";
  nombre: string;
  descripcion: string | null;
  url: string;
  creadaEn: string;
}

export function GaleriaPaciente({ imagenes }: { imagenes: ImagenGaleria[] }) {
  const [indiceAbierto, setIndiceAbierto] = useState<number | null>(null);
  const [modoComparar, setModoComparar] = useState(false);
  const [seleccionadas, setSeleccionadas] = useState<string[]>([]);

  function alternarSeleccion(id: string) {
    setSeleccionadas((prev) =>
      prev.includes(id)
        ? prev.filter((s) => s !== id)
        : prev.length < 2
          ? [...prev, id]
          : [prev[1], id]
    );
  }

  async function descargar(id: string, nombre: string) {
    const res = await crearUrlDescarga(id);
    if ("error" in res || !res.url) return;
    // Un <a download> es mas confiable que window.open tras un await: el
    // navegador puede bloquear window.open() por no ocurrir sincronamente
    // dentro del gesto del usuario.
    const enlace = document.createElement("a");
    enlace.href = res.url;
    enlace.download = nombre;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
  }

  const imagenesComparar = imagenes.filter((img) => seleccionadas.includes(img.id));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-muted-foreground text-sm">
          {imagenes.length} archivo{imagenes.length === 1 ? "" : "s"}
        </p>
        <Button
          type="button"
          variant={modoComparar ? "secondary" : "outline"}
          size="sm"
          onClick={() => {
            setModoComparar((v) => !v);
            setSeleccionadas([]);
          }}
        >
          <Columns2 />
          {modoComparar ? "Salir de comparar" : "Comparar antes/después"}
        </Button>
      </div>

      {modoComparar && (
        <p className="text-muted-foreground text-xs">
          Selecciona 2 imágenes para compararlas lado a lado.
        </p>
      )}

      {modoComparar && imagenesComparar.length === 2 && (
        <div className="grid grid-cols-2 gap-4">
          {imagenesComparar.map((img) => (
            <figure key={img.id} className="flex flex-col gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.url}
                alt={img.nombre}
                className="aspect-square w-full rounded-lg border object-cover"
              />
              <figcaption className="text-muted-foreground text-center text-xs">
                {new Date(img.creadaEn).toLocaleDateString("es-PE")}
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {imagenes.map((img, index) => (
          <button
            key={img.id}
            type="button"
            onClick={() =>
              modoComparar ? alternarSeleccion(img.id) : setIndiceAbierto(index)
            }
            className={cn(
              "group relative aspect-square overflow-hidden rounded-lg border",
              modoComparar && seleccionadas.includes(img.id) && "ring-primary ring-2"
            )}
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
              {imagenes[indiceAbierto].nombre} ·{" "}
              {tipoImagenLabels[imagenes[indiceAbierto].tipo]}
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                descargar(imagenes[indiceAbierto].id, imagenes[indiceAbierto].nombre)
              }
            >
              <Download />
              Descargar
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
