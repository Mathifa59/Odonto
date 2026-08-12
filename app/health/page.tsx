import { createClient } from "@/lib/supabase/server";

export default async function HealthPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("health_check");

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
      <h1 className="text-xl font-semibold">Estado de conexión a Supabase</h1>
      {error ? (
        <p className="text-destructive">Error: {error.message}</p>
      ) : (
        <p className="text-muted-foreground">
          Conexión OK — respuesta del servidor: <code>{data}</code>
        </p>
      )}
    </main>
  );
}
