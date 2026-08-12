export interface InfoPlanClinica {
  estado: string;
  plan: string;
  trial_termina: string;
}

export function diasRestantesTrial(trialTermina: string): number {
  const ms = new Date(trialTermina).getTime() - Date.now();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

export function esSoloLectura(clinica: InfoPlanClinica): boolean {
  if (clinica.estado === "solo_lectura") return true;
  if (clinica.estado === "activa" && clinica.plan === "trial") {
    return diasRestantesTrial(clinica.trial_termina) <= 0;
  }
  return false;
}
