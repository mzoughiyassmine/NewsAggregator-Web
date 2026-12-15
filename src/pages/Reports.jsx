import { useCallback, useRef, useState } from "react";
import AdminLayout from "../components/AdminLayout";
import PagedList, { formatDate } from "../components/PagedList";
import { getReports, treatReport } from "../services/adminService";
import "../styles/categories.css";

// Nombre de lecteurs différents à partir duquel un article devient prioritaire
const PRIORITY_THRESHOLD = 5;

// Chargement de tous les signalements par pages, puis filtrage dans le navigateur
const FETCH_SIZE = 100;
const MAX_FETCH_PAGES = 50; // garde-fou : 5000 signalements maximum

const CONFIRMATIONS = {
  ignore: "Ignorer ce signalement ? L'article reste visible.",
  "hide-article": "Masquer cet article pour tous les lecteurs ?",
  "restore-article": "Rendre cet article de nouveau visible ?",
};

const STATUS_LABELS = {
  pending: "En attente",
  treated: "Traité",
  hidden: "Article masqué",
};

// Le lien vient d'un flux tiers : on n'accepte que http et https
function safeHref(link) {
  try {
    const url = new URL(link);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function getStatus(report) {
  if (report.articleHidden) return "hidden";
  if (report.treated) return "treated";
  return "pending";
}

function isWithinPeriod(value, period) {
  if (period === "all") return true;
  if (!value) return false;

  const createdAt = new Date(value);
  if (Number.isNaN(createdAt.getTime())) return false;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const startDate = new Date(today);
  if (period === "7days") startDate.setDate(startDate.getDate() - 6);
  else if (period === "30days") startDate.setDate(startDate.getDate() - 29);

  return createdAt >= startDate && createdAt < tomorrow;
}

async function fetchAllReports() {
  const all = [];
  let page = 0;
  let totalPages = 1;

  while (page < totalPages && page < MAX_FETCH_PAGES) {
    const data = await getReports(page, FETCH_SIZE);
    all.push(...(data?.content ?? []));
    totalPages = data?.totalPages ?? 1;
    page += 1;
  }

  return all;
}

export default function Reports() {
  const [actionError, setActionError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [period, setPeriod] = useState("all");

  // Liste complète gardée en mémoire : changer un filtre ne rappelle pas le serveur
  const cacheRef = useRef(null);

  const fetchPage = useCallback(
    async (page, size) => {
      if (!cacheRef.current) {
        cacheRef.current = await fetchAllReports();
      }

      const query = search.trim().toLowerCase();
      const filtered = cacheRef.current.filter((report) => {
        if (status !== "all" && getStatus(report) !== status) return false;
        if (!isWithinPeriod(report.createdAt, period)) return false;
        if (!query) return true;

        const text = [
          report.article?.title,
          report.reason,
          report.readerName,
          report.readerEmail,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return text.includes(query);
      });

      const start = page * size;
      return {
        content: filtered.slice(start, start + size),
        totalElements: filtered.length,
        totalPages: Math.max(1, Math.ceil(filtered.length / size)),
      };
    },
    [search, status, period]
  );

  const handle = async (report, action, reload) => {
    if (!window.confirm(CONFIRMATIONS[action])) return;

    setActionError("");
    try {
      await treatReport(report.id, action);
      cacheRef.current = null; // forcer un rechargement à jour
      reload();
    } catch (error) {
      setActionError(error.message);
    }
  };

  const button = (label, report, action, reload, extra = "") => (
    <button
      type="button"
      className={`sources__btn ${extra}`}
      onClick={() => handle(report, action, reload)}
    >
      {label}
    </button>
  );

  const hasFilter = search.trim() !== "" || status !== "all" || period !== "all";

  const toolbar = (
    <div className="categories__toolbar">
      <input
        type="search"
        className="sources-page__search"
        placeholder="Rechercher (article, motif, lecteur)"
        aria-label="Rechercher un signalement"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <select
        className="categories__date-filter"
        aria-label="Filtrer par statut"
        value={status}
        onChange={(event) => setStatus(event.target.value)}
      >
        <option value="all">Tous les statuts</option>
        <option value="pending">{STATUS_LABELS.pending}</option>
        <option value="treated">{STATUS_LABELS.treated}</option>
        <option value="hidden">{STATUS_LABELS.hidden}</option>
      </select>
      <select
        className="categories__date-filter"
        aria-label="Filtrer par date du signalement"
        value={period}
        onChange={(event) => setPeriod(event.target.value)}
      >
        <option value="all">Toutes les dates</option>
        <option value="today">Aujourd'hui</option>
        <option value="7days">7 derniers jours</option>
        <option value="30days">30 derniers jours</option>
      </select>
    </div>
  );

  return (
    <AdminLayout>
      <main className="sources sources-page">
        <header className="sources-page__header">
          <div>
            <p className="sources-page__eyebrow">MODÉRATION</p>
            <h1 className="sources__title">Signalements</h1>
          </div>
        </header>

        {actionError && (
          <p className="sources__alert" role="alert">
            {actionError}
          </p>
        )}

        <PagedList
          fetchPage={fetchPage}
          resetKey={`${search}|${status}|${period}`}
          toolbar={toolbar}
          columns={["Article", "Motif", "Lecteur", "Date", "Statut", "Actions"]}
          emptyText={
            hasFilter
              ? "Aucun signalement ne correspond à votre recherche."
              : "Aucun signalement reçu."
          }
          renderRow={(report, _updateItem, reload) => {
            const href = safeHref(report.article.link);
            const reportStatus = getStatus(report);
            const pending = reportStatus === "pending";
            const isPriority = pending && report.reportCount >= PRIORITY_THRESHOLD;
            return (
              <tr key={report.id} className={isPriority ? "moderation__priority" : undefined}>
                <td className="articles__title-cell">
                  {href ? (
                    <a
                      className="articles__link"
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {report.article.title}
                    </a>
                  ) : (
                    <span className="sources__name">{report.article.title}</span>
                  )}
                  {pending && (
                    <>
                      <br />
                      <small className="moderation__count">
                        {isPriority && "Prioritaire · "}
                        Signalé par {report.reportCount} lecteur
                        {report.reportCount > 1 ? "s" : ""}
                      </small>
                    </>
                  )}
                </td>
                <td className="moderation__reason">{report.reason}</td>
                <td>
                  {report.readerName}
                  <br />
                  <small>{report.readerEmail}</small>
                </td>
                <td className="sources__date">{formatDate(report.createdAt)}</td>
                <td>{STATUS_LABELS[reportStatus]}</td>
                <td className="moderation__actions">
                  {report.articleHidden ? (
                    button("Restaurer", report, "restore-article", reload)
                  ) : (
                    <>
                      {pending && button("Ignorer", report, "ignore", reload)}
                      {button("Masquer", report, "hide-article", reload, "moderation__danger")}
                    </>
                  )}
                </td>
              </tr>
            );
          }}
        />
      </main>
    </AdminLayout>
  );
}