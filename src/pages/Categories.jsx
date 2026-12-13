import { useEffect, useRef, useState } from "react";
import AdminLayout from "../components/AdminLayout";
import CategoryForm from "../components/CategoryForm";
import { deleteCategory, getCategories } from "../services/categoryService";
import "../styles/sources.css";
import "../styles/categories.css";

// Même valeur que CategoryInitializer.DEFAULT_KEY côté Backend
const DEFAULT_KEY = "autres";

const isDefault = (category) => category.name.trim().toLowerCase() === DEFAULT_KEY;

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

function isWithinCreationPeriod(value, period) {
  if (period === "all") return true;

  if (!value) return false;

  const createdAt = new Date(value);

  if (Number.isNaN(createdAt.getTime())) return false;

  const now = new Date();

  // Début de la journée actuelle
  const today = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  // Début de demain (limite exclusive)
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  let startDate = new Date(today);

  if (period === "7days") {
    startDate.setDate(startDate.getDate() - 6);
  } else if (period === "30days") {
    startDate.setDate(startDate.getDate() - 29);
  }

  return createdAt >= startDate && createdAt < tomorrow;
}

function sortByDate(list) {
  return [...list].sort((a, b) => {
    const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;

    return dateB - dateA;
  });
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
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState("all");

  const formRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    getCategories()
      .then((data) => {
        if (!cancelled) setCategories(sortByDate(data));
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

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSaved = (saved, mode) => {
    setActionError("");
    if (mode === "created") {
      setCategories((current) => sortByDate([...current, saved]));
      setNotice(`La catégorie « ${saved.name} » a été créée.`);
    } else {
      setCategories((current) =>
        sortByDate(current.map((c) => (c.id === saved.id ? saved : c)))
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
    scrollToForm();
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

  const query = search.trim().toLowerCase();
  const filteredCategories = categories.filter((category) => {
    const keywords = (category.keywords ?? []).join(" ").toLowerCase();
    const matchesSearch =!query ||category.name.toLowerCase().includes(query) ||keywords.includes(query);
    const matchesDate = isWithinCreationPeriod(category.createdAt,period);
    return matchesSearch && matchesDate;
  });


  return (
    <AdminLayout>
      <main className="sources sources-page">
        <header className="sources-page__header">
          <div>
            <p className="sources-page__eyebrow">ORGANISATION</p>
            <h1 className="sources__title">Catégories</h1>
          </div>
        </header>

        {notice && (
          <p className="sources__notice sources-page__message" role="status">
            {notice}
          </p>
        )}

        {actionError && (
          <p className="sources__alert sources-page__message" role="alert">
            {actionError}
          </p>
        )}

        <div className="sources-page__grid">
          {/* LISTE */}
          <section className="sources__card">
            <div className="categories__toolbar">
              <input
                type="search"
                className="sources-page__search"
                placeholder="Rechercher une catégorie"
                aria-label="Rechercher une catégorie"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <select
                className="categories__date-filter"
                aria-label="Filtrer par date de création"
                value={period}
                onChange={(event) => setPeriod(event.target.value)}
              >
                <option value="all">Toutes les dates</option>
                <option value="today">Aujourd'hui</option>
                <option value="7days">7 derniers jours</option>
                <option value="30days">30 derniers jours</option>
              </select>
            </div>

            {loading && <p className="sources__state">Chargement des catégories…</p>}

            {!loading && error && (
              <p className="sources__alert" role="alert">
                {error}
              </p>
            )}

            {!loading && !error && categories.length === 0 && (
              <p className="sources__state">Aucune catégorie créée pour le moment.</p>
            )}

            {!loading && !error && categories.length > 0 && filteredCategories.length === 0 && (
              <p className="sources__state">Aucune catégorie ne correspond à votre recherche.</p>
            )}

            {!loading && !error && filteredCategories.length > 0 && (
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
                    {filteredCategories.map((category) => {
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

          {/* FORMULAIRE */}
          <section className="sources__card sources-page__form" ref={formRef}>
            <CategoryForm
              key={editing ? editing.id : "new"}
              category={editing}
              onSaved={handleSaved}
              onCancel={() => setEditing(null)}
            />
          </section>
        </div>
      </main>
    </AdminLayout>
  );
}