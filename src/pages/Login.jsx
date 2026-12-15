import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../styles/Login.css";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate({ email, password }) {
  const errors = {};
  if (!email.trim()) errors.email = "L’email est obligatoire";
  else if (!EMAIL_RE.test(email.trim())) errors.email = "Format d’email invalide";
  if (!password) errors.password = "Le mot de passe est obligatoire";
  return errors;
}

function EyeIcon({ off }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
         strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M4 4l16 16" />}
    </svg>
  );
}

export default function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destination = location.state?.from?.pathname || "/dashboard";

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
    setServerError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    setServerError("");
    try {
      await login(form.email.trim(), form.password);
      navigate(destination, { replace: true });
    } catch (error) {
      setServerError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login">
      <aside className="login__brand">
        <div className="login__logo">
        <img
          src="/logo-news.png"
          alt=""
          className="login__logo-img"
          width="40"
          height="40"
        />
        <span className="login__name">
          Newsly<span className="login__dot">.</span>
        </span>
      </div>

        <div className="login__main">
          <p className="login__tagline">Gérez les sources, les articles et les lecteurs depuis un seul espace.</p>
          <ul className="login__points">
            <li><strong>Sources</strong><span>Ajoutez et activez les flux d’actualité.</span></li>
            <li><strong>Articles</strong><span>Relisez et organisez les contenus collectés.</span></li>
            <li><strong>Lecteurs</strong><span>Suivez les comptes et gérez leurs accès.</span></li>
          </ul>
        </div>

        <p className="login__footnote">Espace réservé aux administrateurs.</p>
      </aside>

      <section className="login__panel">
        <form className="login__form" onSubmit={handleSubmit} noValidate>
          <h1>Connexion administrateur</h1>
          <p className="login__hint">Utilisez votre compte administrateur pour accéder au tableau de bord.</p>

          {serverError && (
            <div className="login__alert" role="alert">{serverError}</div>
          )}

          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" autoComplete="username"
                   value={form.email} onChange={handleChange}
                   aria-invalid={Boolean(errors.email)}
                   aria-describedby={errors.email ? "email-error" : undefined} />
            {errors.email && <p className="field__error" id="email-error">{errors.email}</p>}
          </div>

          <div className="field">
            <label htmlFor="password">Mot de passe</label>
            <div className="field__password">
              <input id="password" name="password"
                     type={showPassword ? "text" : "password"}
                     autoComplete="current-password"
                     value={form.password} onChange={handleChange}
                     aria-invalid={Boolean(errors.password)}
                     aria-describedby={errors.password ? "password-error" : undefined} />
              <button type="button" className="field__toggle"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}>
                <EyeIcon off={showPassword} />
              </button>
            </div>
            {errors.password && <p className="field__error" id="password-error">{errors.password}</p>}
          </div>

          <button type="submit" className="login__submit" disabled={loading}>
            {loading ? "Connexion en cours…" : "Se connecter"}
          </button>
        </form>
      </section>
    </main>
  );
}