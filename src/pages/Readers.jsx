import { useState } from "react";
import AdminLayout from "../components/AdminLayout";
import PagedList, { formatDate } from "../components/PagedList";
import { activateReader, blockReader, getReaders } from "../services/adminService";

const STATUS = {
  ACTIVE: "Actif",
  PENDING: "En attente",
  BLOCKED: "Désactivé",
};

export default function Readers() {
  const [actionError, setActionError] = useState("");

  const handleBlock = async (reader, updateItem) => {
    const confirmed = window.confirm(
      `Désactiver le compte de ${reader.name} (${reader.email}) ?\nCe lecteur ne pourra plus se connecter.`
    );
    if (!confirmed) return;

    setActionError("");
    try {
      updateItem(await blockReader(reader.id));
    } catch (error) {
      setActionError(error.message);
    }
  };

  const handleActivate = async (reader, updateItem) => {
    if (!window.confirm(`Réactiver le compte de ${reader.name} (${reader.email}) ?`)) return;

    setActionError("");
    try {
      updateItem(await activateReader(reader.id));
    } catch (error) {
      setActionError(error.message);
    }
  };

  return (
    <AdminLayout>
      <main className="sources sources-page">
        <header className="sources-page__header">
          <div>
            <p className="sources-page__eyebrow">INSCRIPTIONS</p>
            <h1 className="sources__title">Comptes lecteurs</h1>
          </div>
        </header>

        {actionError && (
          <p className="sources__alert" role="alert">
            {actionError}
          </p>
        )}

        <PagedList
          fetchPage={getReaders}
          columns={["Nom", "Email", "Inscrit le", "Statut", "Action"]}
          emptyText="Aucun lecteur inscrit pour le moment."
          renderRow={(reader, updateItem) => (
            <tr key={reader.id}>
              <td className="sources__name">{reader.name}</td>
              <td>{reader.email}</td>
              <td className="sources__date">{formatDate(reader.createdAt)}</td>
              <td>
                <span className={`moderation__status moderation__status--${reader.status}`}>
                  {STATUS[reader.status] ?? reader.status}
                </span>
              </td>
              <td>
                {reader.status === "BLOCKED" ? (
                  <button
                    type="button"
                    className="sources__btn"
                    onClick={() => handleActivate(reader, updateItem)}
                  >
                    Réactiver
                  </button>
                ) : (
                  <button
                    type="button"
                    className="sources__btn moderation__danger"
                    onClick={() => handleBlock(reader, updateItem)}
                  >
                    Désactiver
                  </button>
                )}
              </td>
            </tr>
          )}
        />
      </main>
    </AdminLayout>
  );
}