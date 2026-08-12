import Link from "next/link";
import { Plus, Search, Users } from "lucide-react";

import { getMiembroActual } from "@/lib/clinica/contexto";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";

const PAGE_SIZE = 20;

export default async function PacientesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { clinica_id, supabase } = await getMiembroActual();
  const { q, page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const desde = (page - 1) * PAGE_SIZE;
  const hasta = desde + PAGE_SIZE - 1;

  let query = supabase
    .from("pacientes")
    .select("id, nombres, apellidos, doc_tipo, doc_numero, telefono", {
      count: "exact",
    })
    .eq("clinica_id", clinica_id)
    .is("eliminado_en", null)
    .order("creado_en", { ascending: false })
    .range(desde, hasta);

  if (q) {
    query = query.or(
      `nombres.ilike.%${q}%,apellidos.ilike.%${q}%,doc_numero.ilike.%${q}%`
    );
  }

  const { data: pacientes, count } = await query;
  const total = count ?? 0;
  const totalPaginas = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Pacientes</h1>
          <p className="text-muted-foreground text-sm">
            {total} paciente{total === 1 ? "" : "s"} registrado
            {total === 1 ? "" : "s"}.
          </p>
        </div>
        <Button asChild>
          <Link href="/pacientes/nuevo">
            <Plus />
            Nuevo paciente
          </Link>
        </Button>
      </div>

      <form className="flex max-w-sm items-center gap-2">
        <div className="relative flex-1">
          <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input
            name="q"
            defaultValue={q}
            placeholder="Buscar por nombre o documento..."
            className="pl-8"
          />
        </div>
        <Button type="submit" variant="outline">
          Buscar
        </Button>
      </form>

      {pacientes && pacientes.length > 0 ? (
        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="text-muted-foreground border-b text-left">
                <tr>
                  <th className="px-6 py-3 font-medium">Nombre</th>
                  <th className="px-6 py-3 font-medium">Documento</th>
                  <th className="px-6 py-3 font-medium">Teléfono</th>
                </tr>
              </thead>
              <tbody>
                {pacientes.map((p) => (
                  <tr key={p.id} className="hover:bg-accent/50 border-b last:border-0">
                    <td className="px-6 py-3">
                      <Link href={`/pacientes/${p.id}`} className="hover:underline">
                        {p.nombres} {p.apellidos}
                      </Link>
                    </td>
                    <td className="text-muted-foreground px-6 py-3 uppercase">
                      {p.doc_tipo} {p.doc_numero}
                    </td>
                    <td className="text-muted-foreground px-6 py-3">
                      {p.telefono ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      ) : (
        <EmptyState
          icon={Users}
          title={q ? "Sin resultados" : "Todavía no hay pacientes"}
          description={
            q
              ? "Prueba con otro nombre o número de documento."
              : "Registra tu primer paciente en menos de 30 segundos."
          }
          action={
            !q && (
              <Button asChild size="sm">
                <Link href="/pacientes/nuevo">Nuevo paciente</Link>
              </Button>
            )
          }
        />
      )}

      {totalPaginas > 1 && (
        <div className="flex items-center justify-center gap-2">
          {page > 1 ? (
            <Button asChild variant="outline" size="sm">
              <Link
                href={`/pacientes?${new URLSearchParams({ ...(q && { q }), page: String(page - 1) })}`}
              >
                Anterior
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Anterior
            </Button>
          )}
          <span className="text-muted-foreground text-sm">
            Página {page} de {totalPaginas}
          </span>
          {page < totalPaginas ? (
            <Button asChild variant="outline" size="sm">
              <Link
                href={`/pacientes?${new URLSearchParams({ ...(q && { q }), page: String(page + 1) })}`}
              >
                Siguiente
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Siguiente
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
