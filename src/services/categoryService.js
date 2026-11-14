import api from "./api";

// Même principe que sourceService.js : une erreur Axios devient un message lisible
function toError(error, fallback) {
  if (!error.response) {
    return new Error("Serveur injoignable. Vérifiez que le backend est démarré.");
  }
  return new Error(error.response.data?.message || fallback);
}

// GET /api/admin/categories -> [{ id, name, createdAt }, ...]
export async function getCategories() {
  try {
    const { data } = await api.get("/admin/categories");
    return data;
  } catch (error) {
    throw toError(error, "Impossible de charger les catégories.");
  }
}

// POST /api/admin/categories avec { name, keywords } -> la catégorie créée
export async function createCategory(name, keywords = []) {
  try {
    const { data } = await api.post("/admin/categories", { name, keywords });
    return data;
  } catch (error) {
    throw toError(error, "Impossible de créer la catégorie.");
  }
}

// PUT /api/admin/categories/{id} avec { name, keywords } -> la catégorie modifiée
export async function updateCategory(id, name, keywords = []) {
  try {
    const { data } = await api.put(`/admin/categories/${id}`, { name, keywords });
    return data;
  } catch (error) {
    throw toError(error, "Impossible de modifier la catégorie.");
  }
}

// DELETE /api/admin/categories/{id} -> 204, pas de contenu
export async function deleteCategory(id) {
  try {
    await api.delete(`/admin/categories/${id}`);
  } catch (error) {
    throw toError(error, "Impossible de supprimer la catégorie.");
  }
}