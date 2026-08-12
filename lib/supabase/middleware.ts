import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const RUTAS_CLINICA = [
  "/onboarding",
  "/dashboard",
  "/pacientes",
  "/agenda",
  "/recetas",
  "/citas",
  "/ajustes",
];
const RUTAS_PACIENTE = ["/portal"];
const RUTAS_AUTH = [
  "/login",
  "/registro",
  "/recuperar-clave",
  "/actualizar-clave",
];

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const esRutaClinica = RUTAS_CLINICA.some((p) => path.startsWith(p));
  const esRutaPaciente = RUTAS_PACIENTE.some((p) => path.startsWith(p));
  const esRutaAuth = RUTAS_AUTH.some((p) => path.startsWith(p));

  if (!user && (esRutaClinica || esRutaPaciente)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }

  if (user && esRutaAuth) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
