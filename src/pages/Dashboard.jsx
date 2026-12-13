import { useEffect, useState } from "react";
import AdminLayout from "../components/AdminLayout";
import { useAuth } from "../context/AuthContext";
import { getArticles } from "../services/articleService";
import { getStats } from "../services/adminService";
import "../styles/dashboard.css";

const ROLE_LABELS = {
  ADMIN: "Administrateur",
  READER: "Lecteur",
};

const WEEK_DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

const STATS_PAGE_SIZE = 100;
const MAX_STATS_PAGES = 20; // garde-fou : 2000 articles maximum
const CHART_HEIGHT = 190;
const AXIS_STEPS = 4;
const DAY_MS = 24 * 60 * 60 * 1000;

function safeHref(link) {
  try {
    const url = new URL(link);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function toDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

// Date de collecte, à défaut date de publication
function articleDate(article) {
  return toDate(article.collectedAt) ?? toDate(article.publishedAt);
}

// Aujourd'hui + les 6 jours précédents
function getWeekStart() {
  const start = startOfDay(new Date());
  start.setDate(start.getDate() - 6);
  return start;
}

function getTodayLabel() {
  return new Date()
    .toLocaleDateString("fr-FR", {
      weekday: "short",
      day: "2-digit",
      month: "long",
    })
    .replace(".", "")
    .toUpperCase();
}

// Charge les pages (du plus récent au plus ancien) jusqu'à dépasser les 7 jours
async function fetchRecentArticles() {
  const from = getWeekStart().getTime();
  const items = [];
  let page = 0;
  let totalPages = 1;

  while (page < totalPages && page < MAX_STATS_PAGES) {
    const data = await getArticles(page, STATS_PAGE_SIZE);
    const pageItems = data?.items ?? [];

    items.push(...pageItems);
    totalPages = data?.totalPages ?? 1;

    const last = pageItems[pageItems.length - 1];
    const lastDate = last ? articleDate(last) : null;
    if (!lastDate || lastDate.getTime() < from) break;

    page += 1;
  }

  return { items };
}

/* Articles par jour, du plus ancien à aujourd'hui (7 jours) */
function getWeeklyStats(articles) {
  const start = getWeekStart();

  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return { date, day: WEEK_DAYS[(date.getDay() + 6) % 7], count: 0 };
  });

  articles.forEach((article) => {
    const date = articleDate(article);
    if (!date) return;
    const diff = Math.round((startOfDay(date) - start) / DAY_MS);
    if (diff >= 0 && diff < 7) days[diff].count += 1;
  });

  return days;
}

/* Graduations "rondes" pour l'axe Y : 0, 5, 10, 15, 20... */
function getAxis(max) {
  const rough = Math.max(max, 1) / AXIS_STEPS;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const normalized = rough / magnitude;
  const nice = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  const step = Math.max(1, nice * magnitude);
  const top = step * AXIS_STEPS;
  const ticks = Array.from({ length: AXIS_STEPS + 1 }, (_, i) => i * step).reverse();
  return { top, ticks };
}

/* Top 4 catégories + une seule ligne "Autres" (le reste, y compris la catégorie "Autres") */
function getCategoryStats(articles) {
  if (articles.length === 0) return [];

  const counts = {};
  articles.forEach((article) => {
    const name = article.categoryName || "Non catégorisé";
    counts[name] = (counts[name] || 0) + 1;
  });

  const top = Object.entries(counts)
    .filter(([name]) => {
      const key = name.trim().toLowerCase();
      return key !== "autres" && key !== "non catégorisé";
    })
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  const topTotal = top.reduce((sum, [, count]) => sum + count, 0);
  const othersCount = articles.length - topTotal;

  if (othersCount > 0) top.push(["Autres", othersCount]);

  return top.map(([name, count]) => ({
    name,
    percent: Math.round((count / articles.length) * 100),
  }));
}

export default function Dashboard() {
  const { user, logout } = useAuth();

  const [articlesData, setArticlesData] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState({});
  const [selectedDay, setSelectedDay] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      setLoading(true);

      const newErrors = {};

      // Les deux chargements sont indépendants : l'échec de l'un ne bloque pas l'autre
      const [articlesResult, statsResult] = await Promise.allSettled([
        fetchRecentArticles(),
        getStats(),
      ]);
      if (cancelled) return;

      if (articlesResult.status === "fulfilled") {
        setArticlesData(articlesResult.value);
      } else {
        newErrors.articles =
          articlesResult.reason?.message || "Erreur de chargement des articles.";
      }

      if (statsResult.status === "fulfilled") {
        setStats(statsResult.value);
      } else {
        console.error("Statistiques :", statsResult.reason?.message);
        newErrors.stats = "Erreur de chargement des statistiques.";
      }

      setErrors(newErrors);
      setLoading(false);
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, []);

  const articles = articlesData?.items ?? [];

  const today = new Date();
  const articlesToday = articles.filter((article) => {
    const date = articleDate(article);
    return date && isSameDay(date, today);
  }).length;

  const weeklyStats = getWeeklyStats(articles);
  const maxWeekly = Math.max(0, ...weeklyStats.map((d) => d.count));
  const axis = getAxis(maxWeekly);

  // Par défaut : aujourd'hui (dernière barre)
  const activeIndex = selectedDay ?? weeklyStats.length - 1;
  const activeDay = weeklyStats[activeIndex];
  const activeLabel = activeDay.date.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const categoryStats = getCategoryStats(articles);

  const initial = (user?.name || user?.email || "?").charAt(0).toUpperCase();

  const display = (value, hasError) => (loading ? "..." : hasError ? "—" : value);

  return (
    <AdminLayout>
      <main className="dashboard">
        {/* EN-TÊTE */}
        <header className="dashboard__header">
          <div>
            <p className="dashboard__date">{getTodayLabel()}</p>
            <h1>Tableau de bord</h1>
          </div>

          <div className="dashboard__header-right">
            <div className="dashboard__profile">
              <span className="dashboard__avatar">{initial}</span>
              <span className="dashboard__profile-name">
                {ROLE_LABELS[user?.role] ?? user?.name ?? "Administrateur"}
              </span>
            </div>

            <button type="button" className="dashboard__logout" onClick={logout}>
              Se déconnecter
            </button>
          </div>
        </header>

        {Object.keys(errors).length > 0 && (
          <div className="dashboard__error" role="alert">
            Certaines données n'ont pas pu être chargées. Vérifiez que le backend est
            démarré.
          </div>
        )}

        {/* CARTES STATISTIQUES */}
        <section className="dashboard__stats">
          <article className="dashboard__stat-card">
            <p className="dashboard__stat-label">Articles collectés aujourd'hui</p>
            <strong className="dashboard__stat-number">
              {display(articlesToday, errors.articles)}
            </strong>
          </article>

          <article className="dashboard__stat-card">
            <p className="dashboard__stat-label">Utilisateurs actifs</p>
            <strong className="dashboard__stat-number">
              {display(stats?.activeReaders, errors.stats)}
            </strong>
          </article>

          <article className="dashboard__stat-card dashboard__stat-card--highlight">
            <p className="dashboard__stat-label">Résumés IA générés</p>
            {/* TODO : à brancher quand la partie résumés IA sera développée */}
            <strong className="dashboard__stat-number">—</strong>
          </article>

          <article className="dashboard__stat-card">
            <p className="dashboard__stat-label">Articles signalés</p>
            <strong className="dashboard__stat-number">
              {display(stats?.reportedArticles, errors.stats)}
            </strong>
          </article>
        </section>

        {/* GRAPHIQUES */}
        <section className="dashboard__middle">
          <article className="dashboard__panel">
            <div className="dashboard__panel-head">
              <h2>Articles collectés par jour</h2>
              <p className="dashboard__chart-summary" aria-live="polite">
                <span className="dashboard__chart-day">{activeLabel}</span>
                {" · "}
                <strong>
                  {activeDay.count} article{activeDay.count > 1 ? "s" : ""}
                </strong>
              </p>
            </div>

            <div className="dashboard__chart">
              {/* Axe Y */}
              <div
                className="dashboard__y-axis"
                style={{ height: CHART_HEIGHT }}
                aria-hidden="true"
              >
                {axis.ticks.map((tick) => (
                  <span key={tick}>{tick}</span>
                ))}
              </div>

              <div className="dashboard__plot">
                {/* Lignes de repère */}
                <div
                  className="dashboard__grid"
                  style={{ height: CHART_HEIGHT }}
                  aria-hidden="true"
                >
                  {axis.ticks.map((tick) => (
                    <div key={tick} className="dashboard__grid-line" />
                  ))}
                </div>

                {/* Barres */}
                <div className="dashboard__bars">
                  {weeklyStats.map((item, index) => {
                    const isActive = index === activeIndex;
                    const heightPercent = (item.count / axis.top) * 100;

                    return (
                      <button
                        type="button"
                        key={item.date.toISOString()}
                        className={`dashboard__bar-col ${
                          isActive ? "dashboard__bar-col--active" : ""
                        }`}
                        onClick={() => setSelectedDay(index)}
                        aria-pressed={isActive}
                        aria-label={`${item.day} : ${item.count} article${
                          item.count > 1 ? "s" : ""
                        }`}
                      >
                        <span
                          className="dashboard__bar-track"
                          style={{ height: CHART_HEIGHT }}
                        >
                          {isActive && (
                            <span className="dashboard__bar-value">{item.count}</span>
                          )}
                          <span
                            className="dashboard__bar"
                            style={{
                              height: item.count === 0 ? 3 : `${heightPercent}%`,
                            }}
                          />
                        </span>
                        <span className="dashboard__bar-label">
                          {item.day} {item.date.getDate()}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </article>

          <article className="dashboard__panel">
            <h2>Répartition par catégorie</h2>

            {loading && <p className="dashboard__empty">Chargement...</p>}

            {!loading && (errors.articles || categoryStats.length === 0) && (
              <p className="dashboard__empty">Aucune donnée disponible.</p>
            )}

            {!loading && !errors.articles && categoryStats.length > 0 && (
              <div className="dashboard__category-list">
                {categoryStats.map((category) => (
                  <div className="dashboard__category-row" key={category.name}>
                    <div className="dashboard__category-info">
                      <span>{category.name}</span>
                      <span>{category.percent} %</span>
                    </div>
                    <div className="dashboard__progress">
                      <div
                        className="dashboard__progress-fill"
                        style={{ width: `${category.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </article>
        </section>

        {/* DERNIERS ARTICLES */}
        <section className="dashboard__panel">
          <h2>Derniers articles collectés</h2>

          {loading && <p className="dashboard__empty">Chargement...</p>}

          {!loading && errors.articles && (
            <p className="dashboard__empty">Impossible de charger les articles.</p>
          )}

          {!loading && !errors.articles && articles.length === 0 && (
            <p className="dashboard__empty">Aucun article collecté pour le moment.</p>
          )}

          {!loading && !errors.articles && articles.length > 0 && (
            <div className="dashboard__table-scroll">
              <table className="dashboard__table">
                <thead>
                  <tr>
                    <th>Titre</th>
                    <th>Source</th>
                    <th>Catégorie</th>
                    <th>Résumé IA</th>
                    <th>Collecté le</th>
                  </tr>
                </thead>

                <tbody>
                  {articles.slice(0, 5).map((article) => {
                    const href = safeHref(article.link);
                    const collected = articleDate(article);

                    return (
                      <tr key={article.id}>
                        <td className="dashboard__article-title">
                          {href ? (
                            <a href={href} target="_blank" rel="noopener noreferrer">
                              {article.title || "Sans titre"}
                            </a>
                          ) : (
                            article.title || "Sans titre"
                          )}
                        </td>
                        <td>{article.sourceName || "—"}</td>
                        <td>{article.categoryName || "Non catégorisé"}</td>
                        <td>—</td>
                        <td>
                          {collected
                            ? collected.toLocaleString("fr-FR", {
                                dateStyle: "short",
                                timeStyle: "short",
                              })
                            : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </AdminLayout>
  );
}