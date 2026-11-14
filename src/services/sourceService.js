import api from "./api";

// Transforme une erreur Axios en message lisible pour l'interface.
// Le Backend renvoie toujours { message: "..." } (voir GlobalExceptionHandler).
function toError(error, fallback) {
  if (!error.response) {
    return new Error("Serveur injoignable. Vérifiez que le backend est démarré.");
  }
  return new Error(error.response.data?.message || fallback);
}

// GET /api/admin/sources -> liste (les plus récentes en premier)
export async function getSources() {
  try {
    const { data } = await api.get("/admin/sources");
    return data;
  } catch (error) {
    throw toError(error, "Impossible de charger les sources.");
  }
}

// POST /api/admin/sources -> { name, url, description }
export async function createSource(source) {
  try {
    const { data } = await api.post("/admin/sources", source);
    return data;
  } catch (error) {
    throw toError(error, "Impossible d'ajouter la source.");
  }
}

// PUT /api/admin/sources/{id}
export async function updateSource(id, source) {
  try {
    const { data } = await api.put(`/admin/sources/${id}`, source);
    return data;
  } catch (error) {
    throw toError(error, "Impossible de modifier la source.");
  }
}

// DELETE /api/admin/sources/{id}
export async function deleteSource(id) {
  try {
    await api.delete(`/admin/sources/${id}`);
  } catch (error) {
    throw toError(error, "Impossible de supprimer la source.");
  }
}