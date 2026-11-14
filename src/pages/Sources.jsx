import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SourceForm from "../components/SourceForm";
import { deleteSource, getSources } from "../services/sourceService";
import "../styles/sources.css";

const STATUS_LABELS = { ACTIVE: "Active", INACTIVE: "Inactive" };

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

export default function Sources() {
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [editing, setEditing] = useState(null);
  const [confirmingId, setConfirmingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    getSources()
      .then((data) => {
        if (!cancelled) setSources(data);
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
  }, []);

  const handleSaved = (saved, mode) => {
    setActionError("");
    if (mode === "created") {
      setSources((current) => [saved, ...current]);
      setNotice(`La source « ${saved.name} » a été ajoutée.`);
    } else {
      setSources((current) => current.map((s) => (s.id === saved.id ? saved : s)));
      setEditing(null);
      setNotice(`La source « ${saved.name} » a été modifiée.`);
    }
  };

  const startEdit = (source) => {
    setNotice("");
    setActionError("");
    setConfirmingId(null);
    setEditing(source);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const askDeleteConfirmation = (source) => {
    setNotice("");
    setActionError("");
    setConfirmingId(source.id);
  };

  const handleDelete = async (source) => {
    setDeletingId(source.id);
    setActionError("");
    setNotice("");
    try {
      await deleteSource(source.id);
      setSources((current) => current.filter((s) => s.id !== source.id));
      if (editing?.id === source.id) setEditing(null);
      setNotice(`La source « ${source.name} » a été supprimée.`);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setDeletingId(null);
      setConfirmingId(null);
    }
  };

  return (
    <main className="sources">
      <div className="sources__inner">
        <header className="sources__header">
          <h1 className="sources__title">Sources RSS</h1>
          <Link className="sources__back" to="/dashboard">
            ← Retour au tableau de bord
          </Link>
        </header>

        <div className="sources__stack">
          <section className="sources__card">
            <SourceForm
              key={editing ? editing.id : "new"}
              source={editing}
              onSaved={handleSaved}
              onCancel={() => setEditing(null)}
            />
          </section>

          {notice && (
            <p className="sources__notice" role="status">
              {notice}
            </p>
          )}

          {actionError && (
            <p className="sources__alert" role="alert">
              {actionError}
            </p>
          )}

          <section className="sources__card">
            {loading && <p className="sources__state">Chargement des sources…</p>}

            {!loading && error && (
              <p className="sources__alert" role="alert">
                {error}
              </p>
            )}

            {!loading && !error && sources.length === 0 && (
              <p className="sources__state">Aucune source RSS enregistrée pour le moment.</p>
            )}

            {!loading && !error && sources.length > 0 && (
              <div className="sources__scroll">
                <table className="sources__table">
                  <caption className="sources__sr">Liste des sources RSS</caption>
                  <thead>
                    <tr>
                      <th scope="col">Source</th>
                      <th scope="col">URL du flux</th>
                      <th scope="col">Statut</th>
                      <th scope="col">Ajoutée le</th>
                      <th scope="col" className="sources__col-actions">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {sources.map((source) => {
                      const isDeleting = deletingId === source.id;
                      return (
                        <tr
                          key={source.id}
                          className={editing?.id === source.id ? "sources__row--editing" : undefined}
                        >
                          <td>
                            <span className="sources__name">{source.name}</span>
                            {source.description && (
                              <p className="sources__desc">{source.description}</p>
                            )}
                          </td>
                          <td className="sources__url">{source.url}</td>
                          <td>
                            <span
                              className={`sources__badge sources__badge--${source.status.toLowerCase()}`}
                            >
                              {STATUS_LABELS[source.status] ?? source.status}
                            </span>
                          </td>
                          <td className="sources__date">{formatDate(source.createdAt)}</td>
                          <td className="sources__actions">
                            {confirmingId === source.id ? (
                              <div
                                className="sources__confirm"
                                role="group"
                                aria-label={`Confirmer la suppression de ${source.name}`}
                              >
                                <span className="sources__confirm-text">Supprimer ?</span>
                                <button
                                  type="button"
                                  className="sources__btn sources__btn--danger"
                                  onClick={() => handleDelete(source)}
                                  disabled={isDeleting}
                                >
                                  {isDeleting ? "Suppression…" : "Confirmer"}
                                </button>
                                <button
                                  type="button"
                                  className="sources__btn"
                                  onClick={() => setConfirmingId(null)}
                                  disabled={isDeleting}
                                >
                                  Annuler
                                </button>
                              </div>
                            ) : (
                              <div className="sources__btns">
                                <button
                                  type="button"
                                  className="sources__btn"
                                  aria-label={`Modifier la source ${source.name}`}
                                  onClick={() => startEdit(source)}
                                >
                                  Modifier
                                </button>
                                <button
                                  type="button"
                                  className="sources__btn sources__btn--danger"
                                  aria-label={`Supprimer la source ${source.name}`}
                                  onClick={() => askDeleteConfirmation(source)}
                                >
                                  Supprimer
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}