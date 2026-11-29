"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { useAuth } from "@/lib/auth";

/** Para páginas que requieren sesión: sin token, manda al login y vuelve después. */
export function RequireAuth({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { ready, loggedIn, user, isAdmin } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (ready && !loggedIn) router.replace(`/ingresar?next=${encodeURIComponent(pathname)}`);
  }, [ready, loggedIn, router, pathname]);

  if (!ready || !loggedIn) return <div className="page" aria-busy="true" />;

  if (admin) {
    if (!user) return <div className="page" aria-busy="true" />;
    if (!isAdmin) {
      return (
        <div className="page page-narrow">
          <div className="empty">
            <h1>Esta sección es para el staff</h1>
            <p>Tu cuenta es de cliente. Si necesitas acceso de administración, pídelo al equipo.</p>
          </div>
        </div>
      );
    }
  }

  return <>{children}</>;
}
