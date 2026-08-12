import { LayoutDashboard } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";

export default function DashboardPage() {
  return (
    <EmptyState
      icon={LayoutDashboard}
      title="Panel en construcción"
      description="Aquí verás las citas de hoy, pacientes nuevos y tratamientos en curso (F8.1)."
    />
  );
}
