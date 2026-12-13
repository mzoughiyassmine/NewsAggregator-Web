import api from "./api";

// Même principe que dans sourceService.js : une erreur Axios devient un message lisible
function toError(error, fallback) {
  if (!error.response) {
    return new Error("Serveur injoignable. Vérifiez que le backend est démarré.");
  }
  return new Error(error.response.data?.message || fallback);
}

export async function getArticles(page = 0,size = 20,search = "",categoryId = "",period = "all") {
  try {
    const { data } = await api.get("/admin/articles", {
      params: {
        page,
        size,
        search: search.trim() || undefined,
        categoryId: categoryId || undefined,
        period: period === "all" ? undefined : period,
      },
    });

    return data;
  } catch (error) {
    throw toError(error, "Impossible de charger les articles.");
  }
}