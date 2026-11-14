import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import CategoryForm from "../components/CategoryForm";
import { deleteCategory, getCategories } from "../services/categoryService";
import "../styles/sources.css";

// Même valeur que CategoryInitializer.DEFAULT_KEY côté Backend
const DEFAULT_KEY = "autres";

const isDefault = (category) => category.name.trim().toLowerCase() === DEFAULT_KEY;

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

// Tri alphabétique français : « Économie » se place avant « Sport »
function sortByName(list) {
  return [...list].sort((a, b) => a.name.localeCompare(b.name, "fr", { sensitivity: "base" }));
}

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [editing, setEditing] = useState(null);
  const [confirmingId, setConfirmingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    getCategories()
      .then((data) => {
        if (!cancelled) setCategories(sortByName(data));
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
      setCategories((current) => sortByName([...current, saved]));
      setNotice(`La catégorie « ${saved.name} » a été créée.`);
    } else {
      setCategories((current) =>
        sortByName(current.map((c) => (c.id === saved.id ? saved : c)))
      );
      setEditing(null);
      setNotice(`La catégorie « ${saved.name} » a été modifiée.`);
    }
  };

  const startEdit = (category) => {
    setNotice("");
    setActionError("");
    setConfirmingId(null);
    setEditing(category);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const askDeleteConfirmation = (category) => {
    setNotice("");
    setActionError("");
    setConfirmingId(category.id);
  };

  const handleDelete = async (category) => {
    setDeletingId(category.id);
    setActionError("");
    setNotice("");
    try {
      await deleteCategory(category.id);
      setCategories((current) => current.filter((c) => c.id !== category.id));
      if (editing?.id === category.id) setEditing(null);
      setNotice(
        `La catégorie « ${category.name} » a été supprimée. Ses articles sont rangés dans « Autres ».`
      );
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
          <h1 className="sources__title">Catégories</h1>
          <Link className="sources__back" to="/dashboard">
            ← Retour au tableau de bord
          </Link>
        </header>

        <div className="sources__stack">
          <section className="sources__card">
            <CategoryForm
              key={editing ? editing.id : "new"}
              category={editing}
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
            {loading && <p className="sources__state">Chargement des catégories…</p>}

            {!loading && error && (
              <p className="sources__alert" role="alert">
                {error}
              </p>
            )}

            {!loading && !error && categories.length === 0 && (
              <p className="sources__state">Aucune catégorie créée pour le moment.</p>
            )}

            {!loading && !error && categories.length > 0 && (
              <div className="sources__scroll">
                <table className="sources__table">
                  <caption className="sources__sr">Liste des catégories</caption>
                  <thead>
                    <tr>
                      <th scope="col">Catégorie</th>
                      <th scope="col">Mots-clés</th>
                      <th scope="col">Créée le</th>
                      <th scope="col" className="sources__col-actions">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((category) => {
                      const isDeleting = deletingId === category.id;
                      return (
                        <tr
                          key={category.id}
                          className={editing?.id === category.id ? "sources__row--editing" : undefined}
                        >
                          <td>
                            <span className="sources__name">{category.name}</span>
                          </td>
                          <td className="sources__desc-cell">
                            {category.keywords?.length > 0 ? category.keywords.join(", ") : "—"}
                          </td>
                          <td className="sources__date">{formatDate(category.createdAt)}</td>
                          <td className="sources__actions">
                            {isDefault(category) ? (
                              <span className="sources__desc-cell">Catégorie par défaut</span>
                            ) : confirmingId === category.id ? (
                              <div
                                className="sources__confirm"
                                role="group"
                                aria-label={`Confirmer la suppression de ${category.name}`}
                              >
                                <span className="sources__confirm-text">Supprimer ?</span>
                                <button
                                  type="button"
                                  className="sources__btn sources__btn--danger"
                                  onClick={() => handleDelete(category)}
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
                                  aria-label={`Modifier la catégorie ${category.name}`}
                                  onClick={() => startEdit(category)}
                                >
                                  Modifier
                                </button>
                                <button
                                  type="button"
                                  className="sources__btn sources__btn--danger"
                                  aria-label={`Supprimer la catégorie ${category.name}`}
                                  onClick={() => askDeleteConfirmation(category)}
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