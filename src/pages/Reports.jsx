import { useState } from "react";
import AdminLayout from "../components/AdminLayout";
import PagedList, { formatDate } from "../components/PagedList";
import { getReports, treatReport } from "../services/adminService";

// Nombre de lecteurs différents à partir duquel un article devient prioritaire
const PRIORITY_THRESHOLD = 5;

const CONFIRMATIONS = {
  ignore: "Ignorer ce signalement ? L'article reste visible.",
  "hide-article": "Masquer cet article pour tous les lecteurs ?",
  "restore-article": "Rendre cet article de nouveau visible ?",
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

export default function Reports() {
  const [actionError, setActionError] = useState("");

  const handle = async (report, action, reload) => {
    if (!window.confirm(CONFIRMATIONS[action])) return;

    setActionError("");
    try {
      await treatReport(report.id, action);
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
          fetchPage={getReports}
          columns={["Article", "Motif", "Lecteur", "Date", "Statut", "Actions"]}
          emptyText="Aucun signalement reçu."
          renderRow={(report, _updateItem, reload) => {
            const href = safeHref(report.article.link);
            const pending = !report.treated && !report.articleHidden;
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
                <td>
                  {report.articleHidden
                    ? "Article masqué"
                    : report.treated
                      ? "Traité"
                      : "En attente"}
                </td>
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