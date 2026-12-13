import { useEffect, useState } from "react";
import AdminLayout from "../components/AdminLayout";
import { getArticles } from "../services/articleService";
import { getCategories } from "../services/categoryService";
import "../styles/sources.css";
import "../styles/articles.css";

const PAGE_SIZE = 20;

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("fr-FR", {
        dateStyle: "medium",
        timeStyle: "short",
      });
}

function safeHref(link) {
  try {
    const url = new URL(link);
    return url.protocol === "http:" || url.protocol === "https:"
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export default function Articles() {
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [period, setPeriod] = useState("all");
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Charger les catégories
  useEffect(() => {
    getCategories()
      .then((result) => setCategories(result))
      .catch((err) => setError(err.message));
  }, []);

  // Charger les articles selon les filtres
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    getArticles(page, PAGE_SIZE, search, categoryId, period)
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
  }, [page, search, categoryId, period]);

  // Réinitialiser la pagination lors d'un changement de filtre
  const handleSearch = (value) => {
    setSearch(value);
    setPage(0);
  };

  const handleCategoryChange = (value) => {
    setCategoryId(value);
    setPage(0);
  };

  const handlePeriodChange = (value) => {
  setPeriod(value);
  setPage(0);
  };

  const goToPage = (next) => {
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const items = data?.items ?? [];

  return (
    <AdminLayout>
      <main className="sources sources-page">
        <header className="sources-page__header">
          <div>
            <p className="sources-page__eyebrow">
              COLLECTE AUTOMATIQUE
            </p>
            <h1 className="sources__title">Articles collectés</h1>
          </div>
        </header>

        <section className="sources__card">

          {/* Recherche et filtre par catégorie */}
          <div className="articles__filters">

            <div className="articles__search">
              <span className="articles__search-icon">⌕</span>
              <input
                type="search"
                placeholder="Rechercher un article ou une source..."
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
                aria-label="Rechercher un article ou une source"
              />
            </div>

            <select
              className="articles__category-filter"
              value={categoryId}
              onChange={(e) => handleCategoryChange(e.target.value)}
              aria-label="Filtrer par catégorie"
            >
              <option value="">Toutes les catégories</option>

              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <select
              className="articles__category-filter"
              value={period}
              onChange={(e) => handlePeriodChange(e.target.value)}
              aria-label="Filtrer par date de collecte" >
              <option value="all">Toutes les dates</option>
              <option value="today">Aujourd'hui</option>
              <option value="7days">Les 7 derniers jours</option>
              <option value="30days">Les 30 derniers jours</option>
            </select>

          </div>

          {loading && (
            <p className="sources__state">
              Chargement des articles…
            </p>
          )}

          {!loading && error && (
            <p className="sources__alert" role="alert">
              {error}
            </p>
          )}

          {!loading && !error && items.length === 0 && (
            <p className="sources__state">
              {search || categoryId || period !== "all"
                ? "Aucun article ne correspond à votre recherche."
                : "Aucun article collecté pour le moment. La collecte a lieu toutes les 60 minutes."}
            </p>
          )}

          {!loading && !error && items.length > 0 && (
            <>
              <p className="articles__meta">
                {data.totalElements} article
                {data.totalElements > 1 ? "s" : ""} trouvé
                {data.totalElements > 1 ? "s" : ""}
              </p>

              <div className="sources__scroll">
                <table className="sources__table">
                  <caption className="sources__sr">
                    Liste des articles collectés
                  </caption>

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
                          <td className="articles__title-cell">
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
                              <span className="sources__name">
                                {article.title}
                              </span>
                            )}
                          </td>

                          <td>{article.sourceName}</td>

                          <td>
                            {article.categoryName ? (
                              <span className="articles__category">
                                {article.categoryName}
                              </span>
                            ) : (
                              "—"
                            )}
                          </td>

                          <td className="sources__date">
                            {formatDate(article.publishedAt)}
                          </td>

                          <td className="sources__date">
                            {formatDate(article.collectedAt)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <nav
                className="articles__pager"
                aria-label="Pagination des articles"
              >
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
      </main>
    </AdminLayout>
  );
}