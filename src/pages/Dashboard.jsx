import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../styles/dashboard.css";

const ROLE_LABELS = { ADMIN: "Administrateur", READER: "Lecteur" };

const SECTIONS = [
  {
    to: "/sources",
    title: "Sources RSS",
    text: "Ajouter, modifier, activer ou désactiver les flux d’actualités.",
  },
  {
    to: "/categories",
    title: "Catégories",
    text: "Créer et gérer les catégories qui classent les articles.",
  },
  {
    to: "/articles",
    title: "Articles collectés",
    text: "Consulter les articles récupérés automatiquement toutes les 60 minutes.",
  },
];

export default function Dashboard() {
  const { user, logout } = useAuth();
  const initial = (user.name || user.email || "?").charAt(0).toUpperCase();

  return (
    <div className="dashboard">
      <header className="dashboard__bar">
        <span className="dashboard__brand">Newsly</span>

        <div className="dashboard__user">
          <span className="dashboard__avatar" aria-hidden="true">
            {initial}
          </span>
          <span className="dashboard__who">
            <span className="dashboard__name">{user.name}</span>
            <span className="dashboard__role">{ROLE_LABELS[user.role] ?? user.role}</span>
          </span>
          <button type="button" className="dashboard__logout" onClick={logout}>
            Se déconnecter
          </button>
        </div>
      </header>

      <main className="dashboard__main">
        <h1 className="dashboard__title">Tableau de bord</h1>
        <p className="dashboard__intro">Bienvenue {user.name}. Choisissez une section à gérer.</p>

        <nav className="dashboard__grid" aria-label="Sections d’administration">
          {SECTIONS.map((section) => (
            <Link key={section.to} className="dashboard__card" to={section.to}>
              <h2 className="dashboard__card-title">{section.title}</h2>
              <p className="dashboard__card-text">{section.text}</p>
              <span className="dashboard__card-link" aria-hidden="true">
                Ouvrir →
              </span>
            </Link>
          ))}
        </nav>
      </main>
    </div>
  );
}