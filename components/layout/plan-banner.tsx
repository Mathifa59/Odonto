import { AlertTriangle, Clock } from "lucide-react";

import { diasRestantesTrial, esSoloLectura, type InfoPlanClinica } from "@/lib/clinica/plan";

export function PlanBanner({ clinica }: { clinica: InfoPlanClinica }) {
  const soloLectura = esSoloLectura(clinica);
  const dias = diasRestantesTrial(clinica.trial_termina);

  if (clinica.plan !== "trial" && clinica.estado !== "solo_lectura") return null;

  if (soloLectura) {
    return (
      <div className="bg-destructive/10 text-destructive flex items-center gap-2 border-b px-6 py-2 text-sm">
        <AlertTriangle className="size-4 shrink-0" />
        Tu prueba gratuita terminó. La clínica está en modo solo lectura:
        puedes ver todo lo cargado, pero no crear ni editar hasta activar un
        plan.
      </div>
    );
  }

  if (clinica.plan === "trial" && dias <= 3) {
    return (
      <div className="flex items-center gap-2 border-b bg-amber-500/10 px-6 py-2 text-sm text-amber-700 dark:text-amber-400">
        <Clock className="size-4 shrink-0" />
        Te quedan {dias} {dias === 1 ? "día" : "días"} de prueba gratuita.
      </div>
    );
  }

  return null;
}
