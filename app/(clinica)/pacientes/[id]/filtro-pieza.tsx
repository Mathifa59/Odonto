"use client";

export function FiltroPieza({
  piezas,
  piezaActual,
}: {
  piezas: string[];
  piezaActual?: string;
}) {
  return (
    <form className="flex items-center gap-2">
      <input type="hidden" name="tab" value="atenciones" />
      <select
        name="pieza"
        defaultValue={piezaActual ?? ""}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="border-input h-9 rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
      >
        <option value="">Todas las piezas</option>
        {piezas.map((p) => (
          <option key={p} value={p}>
            Pieza {p}
          </option>
        ))}
      </select>
    </form>
  );
}
