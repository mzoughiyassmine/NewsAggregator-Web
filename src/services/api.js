import axios from "axios";

export const STORAGE_KEY = "newsagg_auth";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: { "Content-Type": "application/json" },
});

// Ajoute le JWT à chaque requête
api.interceptors.request.use((config) => {
  try {
    const session = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (session?.token) {
      config.headers.Authorization = `Bearer ${session.token}`;
    }
  } catch {
    /* session illisible : on envoie la requête sans token */
  }
  return config;
});

// Token expiré ou invalide : on vide la session et on revient au login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginCall = error.config?.url === "/auth/login";
    if (error.response?.status === 401 && !isLoginCall) {
      localStorage.removeItem(STORAGE_KEY);
      window.location.assign("/login");
    }
    return Promise.reject(error);
  }
);

// POST /api/auth/login -> { token, name, email, role }
export async function loginAdmin(email, password) {
  try {
    const { data } = await api.post("/auth/login", { email, password });
    return data;
  } catch (error) {
    if (!error.response) {
      throw new Error("Serveur injoignable. Vérifiez que le backend est démarré.", {
        cause: error,
      });
    }
    // Le GlobalExceptionHandler renvoie toujours { message: "..." }
    throw new Error(error.response.data?.message || "Connexion impossible. Réessayez.", {
      cause: error,
    });
  }
}

export default api;