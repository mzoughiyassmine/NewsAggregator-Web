import { useState } from "react";
import { createCategory, updateCategory } from "../services/categoryService";

const MAX_NAME = 50;
const MAX_KEYWORDS = 20;
const MAX_KEYWORD_LENGTH = 30;

// "IA, Smartphone, , ia" -> ["ia", "smartphone"]
function parseKeywords(text) {
  const cleaned = text
    .split(",")
    .map((k) => k.trim().replace(/\s+/g, " ").toLowerCase())
    .filter((k) => k.length > 0);
  return [...new Set(cleaned)];
}

export default function CategoryForm({ category = null, onSaved, onCancel }) {
  const isEditing = category !== null;

  // La page utilise key={...} pour recréer le formulaire à chaque changement de mode,
  // donc ces valeurs initiales sont recalculées au bon moment
  const [name, setName] = useState(category?.name ?? "");
  const [keywordsText, setKeywordsText] = useState(category?.keywords?.join(", ") ?? "");
  const [nameError, setNameError] = useState("");
  const [keywordsError, setKeywordsError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError("");

    const trimmed = name.trim();
    const keywords = parseKeywords(keywordsText);

    let nameMsg = "";
    let keywordsMsg = "";

    if (!trimmed) {
      nameMsg = "Le nom de la catégorie est obligatoire.";
    } else if (trimmed.length > MAX_NAME) {
      nameMsg = `Le nom ne doit pas dépasser ${MAX_NAME} caractères.`;
    }

    if (keywords.length > MAX_KEYWORDS) {
      keywordsMsg = `Maximum ${MAX_KEYWORDS} mots-clés.`;
    } else if (keywords.some((k) => k.length > MAX_KEYWORD_LENGTH)) {
      keywordsMsg = `Chaque mot-clé doit faire ${MAX_KEYWORD_LENGTH} caractères au maximum.`;
    }

    setNameError(nameMsg);
    setKeywordsError(keywordsMsg);
    if (nameMsg || keywordsMsg) return;

    setSubmitting(true);
    try {
      if (isEditing) {
        const saved = await updateCategory(category.id, trimmed, keywords);
        onSaved(saved, "updated");
      } else {
        const saved = await createCategory(trimmed, keywords);
        setName("");
        setKeywordsText("");
        onSaved(saved, "created");
      }
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="source-form source-form--single" onSubmit={handleSubmit} noValidate>
      <h2 className="source-form__title">
        {isEditing ? `Modifier « ${category.name} »` : "Nouvelle catégorie"}
      </h2>

      {submitError && (
        <p className="sources__alert" role="alert">
          {submitError}
        </p>
      )}

      <div className="source-form__field">
        <label className="source-form__label" htmlFor="category-name">
          Nom de la catégorie
        </label>
        <input
          id="category-name"
          className="source-form__input"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={nameError ? "true" : "false"}
          aria-describedby={nameError ? "category-name-error" : undefined}
          placeholder="Ex. : Sport"
          disabled={submitting}
        />
        {nameError && (
          <p id="category-name-error" className="source-form__error">
            {nameError}
          </p>
        )}
      </div>

      <div className="source-form__field">
        <label className="source-form__label" htmlFor="category-keywords">
          Mots-clés (facultatif)
        </label>
        <textarea
          id="category-keywords"
          className="source-form__input"
          rows={3}
          value={keywordsText}
          onChange={(e) => setKeywordsText(e.target.value)}
          aria-invalid={keywordsError ? "true" : "false"}
          aria-describedby="category-keywords-hint"
          placeholder="football, match, championnat, tennis"
          disabled={submitting}
        />
        <p id="category-keywords-hint" className="source-form__hint">
          Séparez les mots-clés par des virgules. Ils servent à classer automatiquement les articles.
        </p>
        {keywordsError && <p className="source-form__error">{keywordsError}</p>}
      </div>

      <div className="source-form__actions">
        <button type="submit" className="source-form__submit" disabled={submitting}>
          {submitting
            ? isEditing ? "Enregistrement…" : "Création…"
            : isEditing ? "Enregistrer les modifications" : "Créer la catégorie"}
        </button>
        {isEditing && (
          <button
            type="button"
            className="source-form__cancel"
            onClick={onCancel}
            disabled={submitting}
          >
            Annuler
          </button>
        )}
      </div>
    </form>
  );
}