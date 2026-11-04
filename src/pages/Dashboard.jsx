import { useAuth } from "../context/AuthContext";

// Page provisoire pour valider le flux d'authentification
export default function Dashboard() {
  const { user, logout } = useAuth();

  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui, sans-serif" }}>
      <h1>Tableau de bord</h1>
      <p>Connecté en tant que {user.name} ({user.email}) — rôle {user.role}.</p>
      <button onClick={logout}>Se déconnecter</button>
    </main>
  );
}