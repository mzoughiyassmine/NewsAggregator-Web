import { useEffect, useState } from "react";
import "../styles/sources.css";
import "../styles/articles.css";
import "../styles/moderation.css";

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

// Carte avec barre d'outils (optionnelle), chargement, erreur, liste vide, tableau et pagination
// - toolbar  : éléments affichés en haut de la carte (recherche, filtres)
// - resetKey : quand cette valeur change (ex. un filtre), on revient à la première page
export default function PagedList({
  fetchPage,
  columns,
  emptyText,
  renderRow,
  toolbar = null,
  resetKey = "",
}) {
  const [page, setPage] = useState(0);
  const [prevResetKey, setPrevResetKey] = useState(resetKey);
  const [version, setVersion] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Retour à la première page quand un filtre change
  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey);
    setPage(0);
  }

  useEffect(() => {
    let cancelled = false;

    fetchPage(page, 20)
      .then((result) => {
        if (!cancelled) {
          setError("");
          setData(result);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fetchPage, page, version]);

  const reload = () => setVersion((current) => current + 1);

  const goToPage = (next) => {
    setLoading(true);
    setError("");
    setPage(next);
  };

  // Remplace une ligne sans recharger la page
  const updateItem = (updated) =>
    setData((current) => ({
      ...current,
      content: current.content.map((item) => (item.id === updated.id ? updated : item)),
    }));

  const items = data?.content ?? [];

  return (
    <section className="sources__card">
      {toolbar}

      {loading && <p className="sources__state">Chargement…</p>}

      {!loading && error && (
        <p className="sources__alert" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && items.length === 0 && (
        <p className="sources__state">{emptyText}</p>
      )}

      {!loading && !error && items.length > 0 && (
        <>
          <p className="articles__meta">Total : {data.totalElements}</p>

          <div className="sources__scroll">
            <table className="sources__table">
              <thead>
                <tr>
                  {columns.map((column) => (
                    <th key={column} scope="col">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>{items.map((item) => renderRow(item, updateItem, reload))}</tbody>
            </table>
          </div>

          {data.totalPages > 1 && (
            <nav className="articles__pager" aria-label="Pagination">
              <button
                type="button"
                className="sources__btn"
                onClick={() => goToPage(page - 1)}
                disabled={page === 0}
              >
                ← Précédent
              </button>
              <span>
                Page {page + 1} sur {data.totalPages}
              </span>
              <button
                type="button"
                className="sources__btn"
                onClick={() => goToPage(page + 1)}
                disabled={page + 1 >= data.totalPages}
              >
                Suivant →
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}