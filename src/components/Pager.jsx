import "../styles/pager.css";

// Première, dernière et voisines de la page courante ; "…" pour les trous
function pageList(current, total) {
  const wanted = [1, total, current - 2, current - 1, current, current + 1, current + 2];
  const pages = [...new Set(wanted)].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  return pages.flatMap((p, i) => (i > 0 && p - pages[i - 1] > 1 ? [`gap-${p}`, p] : [p]));
}

// page commence à 0, comme dans l'API
export default function Pager({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;

  const button = (label, next, disabled) => (
    <button type="button" className="sources__btn" onClick={() => onChange(next)} disabled={disabled}>
      {label}
    </button>
  );

  return (
    <nav className="pager" aria-label="Pagination">
      <div className="pager__pages">
        {button("← Précédent", page - 1, page === 0)}
        {pageList(page + 1, totalPages).map((item) =>
          typeof item === "string" ? (
            <span key={item}>…</span>
          ) : (
            <button
              key={item}
              type="button"
              className={`pager__number ${item === page + 1 ? "pager__number--active" : ""}`}
              aria-current={item === page + 1 ? "page" : undefined}
              onClick={() => onChange(item - 1)}
            >
              {item}
            </button>
          )
        )}
        {button("Suivant →", page + 1, page + 1 >= totalPages)}
      </div>
    </nav>
  );
}