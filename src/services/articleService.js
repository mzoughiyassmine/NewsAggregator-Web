import api from "./api";

// Même principe que dans sourceService.js : une erreur Axios devient un message lisible
function toError(error, fallback) {
  if (!error.response) {
    return new Error("Serveur injoignable. Vérifiez que le backend est démarré.");
  }
  return new Error(error.response.data?.message || fallback);
}

// GET /api/admin/articles?page=0&size=20 -> { items, page, size, totalElements, totalPages }
export async function getArticles(page = 0, size = 20) {
  try {
    const { data } = await api.get("/admin/articles", { params: { page, size } });
    return data;
  } catch (error) {
    throw toError(error, "Impossible de charger les articles.");
  }
}