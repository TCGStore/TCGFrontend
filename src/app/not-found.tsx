import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page page-narrow">
      <div className="empty">
        <h1>Esta página no existe</h1>
        <p>Puede que el enlace esté mal escrito o que el producto ya no esté en el catálogo.</p>
        <Link href="/catalogo" className="btn">
          Ir al catálogo
        </Link>
      </div>
    </div>
  );
}
