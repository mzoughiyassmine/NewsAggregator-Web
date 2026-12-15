import { Link, NavLink } from "react-router-dom";
import { Flag, LayoutDashboard, Newspaper, Rss, Tag, Users } from "lucide-react";
import "../styles/admin-layout.css";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard, end: true },
  { to: "/articles", label: "Articles", icon: Newspaper },
  { to: "/sources", label: "Sources RSS", icon: Rss },
  { to: "/categories", label: "Catégories", icon: Tag },
  { to: "/readers", label: "Lecteurs", icon: Users },
  { to: "/reports", label: "Signalements", icon: Flag },
];

export default function AdminLayout({ children }) {
  return (
    <div className="admin">
      <aside className="admin__sidebar">
        <Link to="/dashboard" className="admin__brand">
        <span className="admin__brand-row">
          <img
            src="/logo-news.png"
            alt=""
            className="admin__brand-logo"
            width="40"
            height="40"
          />
          <span className="admin__brand-name">
            Newsly<span className="admin__brand-dot">.</span>
          </span>
        </span>
        <span className="admin__brand-sub">Administration</span>
      </Link>

        <nav className="admin__nav" aria-label="Navigation principale">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `admin__nav-link ${isActive ? "admin__nav-link--active" : ""}`
                }
              >
                <span className="admin__nav-icon">
                  <Icon size={16} strokeWidth={2} />
                </span>
                {item.label}
              </NavLink>
            );
          })}
        </nav>
      </aside>

      <div className="admin__content">{children}</div>
    </div>
  );
}