"use client";

import { useQuery } from "@apollo/client/react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";

import { CartDocument, UnreadNotificationCountDocument } from "@/graphql/generated";
import { useAuth } from "@/lib/auth";

import { BellIcon, CartIcon, UserIcon } from "./Icons";

const NAV = [
  { href: "/catalogo?type=CARD", label: "Cartas", match: "CARD" },
  { href: "/catalogo?type=BOOSTER_PACK", label: "Sobres", match: "BOOSTER_PACK" },
  { href: "/catalogo?type=BOOSTER_BOX", label: "Booster boxes", match: "BOOSTER_BOX" },
  { href: "/catalogo?type=ELITE_TRAINER_BOX", label: "Elite Trainer Box", match: "ELITE_TRAINER_BOX" },
  { href: "/catalogo?gradedOnly=1", label: "Gradeadas", match: "graded" },
  { href: "/catalogo", label: "Todo el catálogo", match: "all" },
];

export function Header() {
  return (
    <header className="site-header">
      <div className="topbar">
        <div className="topbar-inner">
          <Link href="/" className="logo" aria-label="TCG Store, inicio">
            <span className="logo-mark" aria-hidden="true" />
            TCG Store
          </Link>
          <Suspense fallback={<SearchForm initial="" />}>
            <SearchFromUrl />
          </Suspense>
          <TopActions />
        </div>
      </div>
      <Suspense fallback={<CategoryNav active={null} />}>
        <CategoryNavFromUrl />
      </Suspense>
    </header>
  );
}

function SearchFromUrl() {
  const params = useSearchParams();
  const pathname = usePathname();
  const q = pathname === "/catalogo" ? (params.get("q") ?? "") : "";
  // key: al cambiar de búsqueda desde otro lado, el campo toma el nuevo valor.
  return <SearchForm key={q} initial={q} />;
}

function SearchForm({ initial }: { initial: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);

  function submit(e: FormEvent) {
    e.preventDefault();
    const q = value.trim();
    router.push(q ? `/catalogo?q=${encodeURIComponent(q)}` : "/catalogo");
  }

  return (
    <form className="search" role="search" onSubmit={submit}>
      <label htmlFor="site-search" className="visually-hidden">
        Buscar en la tienda
      </label>
      <input
        id="site-search"
        type="search"
        placeholder="Busca una carta, un sobre o una caja"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoComplete="off"
      />
      <button type="submit">Buscar</button>
    </form>
  );
}

function CategoryNavFromUrl() {
  const params = useSearchParams();
  const pathname = usePathname();
  let active: string | null = null;
  if (pathname === "/catalogo") {
    active = params.get("gradedOnly") ? "graded" : (params.get("type") ?? (params.size === 0 ? "all" : null));
  }
  return <CategoryNav active={active} />;
}

function CategoryNav({ active }: { active: string | null }) {
  const { isAdmin } = useAuth();
  return (
    <nav className="catnav" aria-label="Categorías">
      <div className="catnav-inner">
        {NAV.map((item) => (
          <Link key={item.href} href={item.href} aria-current={active === item.match ? "page" : undefined}>
            {item.label}
          </Link>
        ))}
        {isAdmin ? (
          <Link href="/admin" className="catnav-admin">
            Panel de administración
          </Link>
        ) : null}
      </div>
    </nav>
  );
}

function TopActions() {
  const { ready, loggedIn, user, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const menuRef = useRef<HTMLDetailsElement>(null);

  const { data: cartData } = useQuery(CartDocument, { skip: !loggedIn });
  const { data: unreadData } = useQuery(UnreadNotificationCountDocument, {
    skip: !loggedIn,
    pollInterval: 30_000,
  });

  // Cierra el menú de cuenta al navegar.
  useEffect(() => {
    if (menuRef.current) menuRef.current.open = false;
  }, [pathname]);

  const cartCount = cartData?.cart.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
  const unread = unreadData?.unreadNotificationCount ?? 0;

  if (!ready) return <div className="top-actions" aria-hidden="true" />;

  if (!loggedIn) {
    return (
      <div className="top-actions">
        <Link href={`/ingresar?next=${encodeURIComponent(pathname)}`} className="top-action">
          <UserIcon />
          <span className="label">Ingresar</span>
        </Link>
        <Link href="/carrito" className="top-action" aria-label="Carrito">
          <CartIcon />
          <span className="label">Carrito</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="top-actions">
      <Link
        href="/notificaciones"
        className="top-action"
        aria-label={unread ? `Notificaciones, ${unread} sin leer` : "Notificaciones"}
      >
        <BellIcon />
        {unread > 0 ? <span className="count-badge">{unread > 99 ? "99+" : unread}</span> : null}
      </Link>
      <details className="account-menu" ref={menuRef}>
        <summary className="top-action">
          <UserIcon />
          <span className="label">{user?.name.split(" ")[0] ?? "Mi cuenta"}</span>
        </summary>
        <div className="account-dropdown">
          {user ? (
            <div className="who">
              <strong>{user.name}</strong>
              {user.email}
            </div>
          ) : null}
          <Link href="/pedidos">Mis pedidos</Link>
          <Link href="/cuenta">Datos y dirección</Link>
          <Link href="/notificaciones">Notificaciones</Link>
          {user?.role === "ADMIN" ? <Link href="/admin">Panel de administración</Link> : null}
          <button
            type="button"
            onClick={async () => {
              await signOut();
              router.push("/");
            }}
          >
            Cerrar sesión
          </button>
        </div>
      </details>
      <Link href="/carrito" className="top-action" aria-label={`Carrito, ${cartCount} productos`}>
        <CartIcon />
        {cartCount > 0 ? <span className="count-badge">{cartCount}</span> : null}
        <span className="label">Carrito</span>
      </Link>
    </div>
  );
}
