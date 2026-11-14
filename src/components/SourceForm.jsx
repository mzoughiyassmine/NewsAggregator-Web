import { useState } from "react";
import { createSource, updateSource } from "../services/sourceService";

// Mêmes règles que SourceRSSRequest côté Backend
const URL_PATTERN = /^https?:\/\/[^\s/$.?#][^\s]*$/;

function initialValues(source) {
  return source
    ? {
        name: source.name,
        url: source.url,
        description: source.description ?? "",
        status: source.status,
      }
    : { name: "", url: "", description: "", status: "ACTIVE" };
}

function validate(values) {
  const errors = {};
  const name = values.name.trim();
  const url = values.url.trim();

  if (!name) {
    errors.name = "Le nom est obligatoire.";
  } else if (name.length > 100) {
    errors.name = "Le nom ne doit pas dépasser 100 caractères.";
  }

  if (!url) {
    errors.url = "L’URL du flux RSS est obligatoire.";
  } else if (url.length > 500) {
    errors.url = "L’URL ne doit pas dépasser 500 caractères.";
  } else if (!URL_PATTERN.test(url)) {
    errors.url = "L’URL doit commencer par http:// ou https:// et être valide.";
  }

  if (values.description.trim().length > 500) {
    errors.description = "La description ne doit pas dépasser 500 caractères.";
  }

  return errors;
}

export default function SourceForm({ source = null, onSaved, onCancel }) {
  const isEdit = Boolean(source);
  const [values, setValues] = useState(() => initialValues(source));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setSubmitError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const found = validate(values);
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      event.currentTarget.elements[firstInvalid].focus();
      return;
    }

    const payload = {
      name: values.name.trim(),
      url: values.url.trim(),
      description: values.description.trim(),
    };

    setSubmitting(true);
    setSubmitError("");
    try {
      if (isEdit) {
        const updated = await updateSource(source.id, { ...payload, status: values.status });
        onSaved(updated, "updated");
      } else {
        const created = await createSource(payload);
        setValues(initialValues(null));
        onSaved(created, "created");
      }
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="source-form" onSubmit={handleSubmit} noValidate>
      <h2 className="source-form__title">
        {isEdit ? "Modifier la source" : "Ajouter une source"}
      </h2>

      {submitError && (
        <p className="sources__alert" role="alert">
          {submitError}
        </p>
      )}

      <div className="source-form__grid">
        <div className="source-form__field">
          <label className="source-form__label" htmlFor="source-name">
            Nom
          </label>
          <input
            className="source-form__input"
            id="source-name"
            name="name"
            type="text"
            autoComplete="off"
            autoFocus={isEdit}
            value={values.name}
            onChange={handleChange}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "source-name-error" : undefined}
          />
          {errors.name && (
            <p className="source-form__error" id="source-name-error">
              {errors.name}
            </p>
          )}
        </div>

        <div className="source-form__field">
          <label className="source-form__label" htmlFor="source-url">
            URL du flux RSS
          </label>
          <input
            className="source-form__input"
            id="source-url"
            name="url"
            type="url"
            autoComplete="off"
            placeholder="https://exemple.com/rss.xml"
            value={values.url}
            onChange={handleChange}
            aria-invalid={Boolean(errors.url)}
            aria-describedby={errors.url ? "source-url-error" : undefined}
          />
          {errors.url && (
            <p className="source-form__error" id="source-url-error">
              {errors.url}
            </p>
          )}
        </div>

        {isEdit && (
          <div className="source-form__field">
            <label className="source-form__label" htmlFor="source-status">
              Statut
            </label>
            <select
              className="source-form__input"
              id="source-status"
              name="status"
              value={values.status}
              onChange={handleChange}
            >
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        )}

        <div className="source-form__field source-form__field--full">
          <label className="source-form__label" htmlFor="source-description">
            Description (facultative)
          </label>
          <textarea
            className="source-form__input"
            id="source-description"
            name="description"
            rows={3}
            value={values.description}
            onChange={handleChange}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? "source-description-error" : undefined}
          />
          {errors.description && (
            <p className="source-form__error" id="source-description-error">
              {errors.description}
            </p>
          )}
        </div>
      </div>

      <div className="source-form__actions">
        <button className="source-form__submit" type="submit" disabled={submitting}>
          {submitting
            ? "Enregistrement…"
            : isEdit
              ? "Enregistrer les modifications"
              : "Ajouter la source"}
        </button>
        {isEdit && (
          <button
            className="source-form__cancel"
            type="button"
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