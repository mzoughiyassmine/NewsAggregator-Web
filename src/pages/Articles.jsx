import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getArticles } from "../services/articleService";
import "../styles/sources.css";
import "../styles/articles.css";

const PAGE_SIZE = 20;

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

// Le lien vient d'un flux tiers : on n'accepte que http et https
// (sinon une adresse de type javascript: pourrait s'exécuter au clic)
function safeHref(link) {
  try {
    const url = new URL(link);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

export default function Articles() {
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    getArticles(page, PAGE_SIZE)
      .then((result) => {
        if (!cancelled) setData(result);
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
  }, [page]);

  const goToPage = (next) => {
    setLoading(true);
    setError("");
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const items = data?.items ?? [];

  return (
    <main className="sources">
      <div className="sources__inner">
        <header className="sources__header">
          <h1 className="sources__title">Articles collectés</h1>
          <Link className="sources__back" to="/dashboard">
            ← Retour au tableau de bord
          </Link>
        </header>

        <div className="sources__stack">
          <section className="sources__card">
            {loading && <p className="sources__state">Chargement des articles…</p>}

            {!loading && error && (
              <p className="sources__alert" role="alert">
                {error}
              </p>
            )}

            {!loading && !error && items.length === 0 && (
              <p className="sources__state">
                Aucun article collecté pour le moment. La collecte a lieu toutes les 60 minutes.
              </p>
            )}

            {!loading && !error && items.length > 0 && (
              <>
                <p className="articles__meta">
                  {data.totalElements} article{data.totalElements > 1 ? "s" : ""} collecté
                  {data.totalElements > 1 ? "s" : ""}
                </p>

                <div className="sources__scroll">
                  <table className="sources__table">
                    <caption className="sources__sr">Liste des articles collectés</caption>
                    <thead>
                      <tr>
                        <th scope="col">Titre</th>
                        <th scope="col">Source</th>
                        <th scope="col">Catégorie</th>
                        <th scope="col">Publié le</th>
                        <th scope="col">Collecté le</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((article) => {
                        const href = safeHref(article.link);
                        return (
                          <tr key={article.id}>
                            <td>
                              {href ? (
                                <a
                                  className="articles__link"
                                  href={href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  {article.title}
                                </a>
                              ) : (
                                <span className="sources__name">{article.title}</span>
                              )}
                            </td>
                            <td>{article.sourceName}</td>
                            <td>
                              {article.categoryName ? (
                                <span className="articles__category">{article.categoryName}</span>
                              ) : (
                                "—"
                              )}
                            </td>
                            <td className="sources__date">{formatDate(article.publishedAt)}</td>
                            <td className="sources__date">{formatDate(article.collectedAt)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <nav className="articles__pager" aria-label="Pagination des articles">
                  <button
                    type="button"
                    className="sources__btn"
                    onClick={() => goToPage(page - 1)}
                    disabled={page === 0}
                  >
                    ← Précédent
                  </button>
                  <span>
                    Page {data.page + 1} sur {data.totalPages}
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
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}