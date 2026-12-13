import api from "./api";

// Une erreur Axios devient un message lisible
function toError(error, fallback) {
  if (!error.response) {
    return new Error("Serveur injoignable. Vérifiez que le backend est démarré.");
  }
  return new Error(error.response.data?.message || fallback);
}

export async function getReaders(page = 0, size = 20, search = "", status = "") {
  try {
    const { data } = await api.get("/admin/readers", {
      params: { page, size, search, status },
    });
    return data;
  } catch (error) {
    throw toError(error, "Impossible de charger les lecteurs.");
  }
}

export async function blockReader(id) {
  try {
    const { data } = await api.put(`/admin/readers/${id}/block`);
    return data;
  } catch (error) {
    throw toError(error, "Impossible de désactiver ce compte.");
  }
}

export async function activateReader(id) {
  try {
    const { data } = await api.put(`/admin/readers/${id}/activate`);
    return data;
  } catch (error) {
    throw toError(error, "Impossible de réactiver ce compte.");
  }
}

// { activeReaders, reportedArticles }
export async function getStats() {
  try {
    const { data } = await api.get("/admin/stats");
    return data;
  } catch (error) {
    throw toError(error, "Impossible de charger les statistiques.");
  }
}

export async function getReports(page = 0, size = 20) {
  try {
    const { data } = await api.get("/admin/reports", { params: { page, size } });
    return data;
  } catch (error) {
    throw toError(error, "Impossible de charger les signalements.");
  }
}

// action : "ignore", "hide-article" ou "restore-article"
export async function treatReport(id, action) {
  try {
    await api.put(`/admin/reports/${id}/${action}`);
  } catch (error) {
    throw toError(error, "Action impossible sur ce signalement.");
  }
}