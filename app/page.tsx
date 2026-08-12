import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-2xl font-semibold">Odonto</h1>
      <p className="text-muted-foreground max-w-md">
        Plataforma de gestión para clínicas odontológicas. En construcción.
      </p>
      <Button asChild>
        <a href="/login">Ingresar</a>
      </Button>
    </main>
  );
}
