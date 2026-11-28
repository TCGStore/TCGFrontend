interface Props {
  page: number;
  pageSize: number;
  totalCount: number;
  onChange: (page: number) => void;
}

/** Páginas visibles: primera, última y dos a cada lado de la actual. */
function pageList(current: number, last: number): (number | "gap")[] {
  const pages = new Set([1, last, current - 2, current - 1, current, current + 1, current + 2]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= last).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

export function Pagination({ page, pageSize, totalCount, onChange }: Props) {
  const last = Math.max(1, Math.ceil(totalCount / pageSize));
  if (last <= 1) return null;

  return (
    <nav className="pagination" aria-label="Páginas">
      <button type="button" onClick={() => onChange(page - 1)} disabled={page <= 1}>
        Anterior
      </button>
      {pageList(page, last).map((p, i) =>
        p === "gap" ? (
          <span key={`gap-${i}`} aria-hidden="true">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === page ? "page" : undefined}
            disabled={p === page}
          >
            {p}
          </button>
        ),
      )}
      <button type="button" onClick={() => onChange(page + 1)} disabled={page >= last}>
        Siguiente
      </button>
    </nav>
  );
}
