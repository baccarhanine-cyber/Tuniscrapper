import { useState, useEffect, useCallback } from "react";
import { io } from "socket.io-client";
import {
  getNotifications,
  marquerLue as apiMarquerLue,
  marquerToutesLues as apiMarquerToutesLues,
  supprimerNotification as apiSupprimer,
  supprimerToutes as apiSupprimerToutes,
} from "../../Services/ApiNotifaction";

let socket = null;

export function useNotifications(userId) {
  const [notifs, setNotifs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Charger les notifs au montage
  useEffect(() => {
    getNotifications()
      .then((res) => setNotifs(res.data))
      .catch((err) => console.error("useNotifications:", err))
      .finally(() => setLoading(false));
  }, []);

  // Connexion Socket.io
  useEffect(() => {
    if (!userId) return;
    socket = io("http://localhost:5000", {
      auth: { token: localStorage.getItem("token") },
    });
    socket.emit("join", userId);
    socket.on("nouvelle_notification", (notif) => {
      setNotifs((prev) => [notif, ...prev]);
    });
    return () => {
      socket.disconnect();
      socket = null;
    };
  }, [userId]);

  // Marquer une notif comme lue
  const marquerLue = useCallback(async (id) => {
    setNotifs((prev) =>
      prev.map((n) => (n._id === id ? { ...n, lu: true } : n)),
    );
    try {
      await apiMarquerLue(id);
    } catch (err) {
      console.error("marquerLue:", err);
      setNotifs((prev) =>
        prev.map((n) => (n._id === id ? { ...n, lu: false } : n)),
      );
    }
  }, []);

  // Marquer toutes comme lues
  const marquerToutesLues = useCallback(async () => {
    setNotifs((prev) => prev.map((n) => ({ ...n, lu: true })));
    try {
      await apiMarquerToutesLues();
    } catch (err) {
      console.error("marquerToutesLues:", err);
    }
  }, []);

  // Supprimer une seule notif
  const supprimer = useCallback(async (id) => {
    setNotifs((prev) => prev.filter((n) => n._id !== id));
    try {
      await apiSupprimer(id);
    } catch (err) {
      console.error("supprimer:", err);
    }
  }, []);

  // Supprimer TOUTES les notifs
  const supprimerToutes = useCallback(async () => {
    setNotifs([]);
    try {
      await apiSupprimerToutes();
    } catch (err) {
      console.error("supprimerToutes:", err);
    }
  }, []);

  const unread = notifs.filter((n) => !n.lu).length;

  return {
    notifs,
    loading,
    unread,
    marquerLue,
    marquerToutesLues,
    supprimer,
    supprimerToutes,
  };
}
