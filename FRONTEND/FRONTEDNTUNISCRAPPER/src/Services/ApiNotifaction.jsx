import axios from "axios";

const BASE = "http://localhost:5000";

// Token depuis localStorage
const authHeader = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  },
});

// Notifications  /api/notifications

// GET  /api/notifications       toutes les notifs de l'employé connecté (30 dernières)
export async function getNotifications() {
  return await axios.get(`${BASE}/api/notifications`, authHeader());
}

// GET  /api/notifications/non-lues
export async function getNonLues() {
  return await axios.get(`${BASE}/api/notifications/non-lues`, authHeader());
}

// PATCH /api/notifications/:id/lu  ( marquer une notif comme lue)
export async function marquerLue(id) {
  return await axios.patch(
    `${BASE}/api/notifications/${id}/lu`,
    {},
    authHeader(),
  );
}

// PATCH /api/notifications/tout-lire (marquer toutes comme lues)
export async function marquerToutesLues() {
  return await axios.patch(
    `${BASE}/api/notifications/tout-lire`,
    {},
    authHeader(),
  );
}

// DELETE /api/notifications/:id    (supprimer une notif)
export async function supprimerNotification(id) {
  return await axios.delete(`${BASE}/api/notifications/${id}`, authHeader());
}

// DELETE /api/notifications        (supprimer toutes les notifs)
export async function supprimerToutes() {
  return await axios.delete(`${BASE}/api/notifications`, authHeader());
}
