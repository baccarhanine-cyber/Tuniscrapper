const Notification = require("../models/NotificationsModel");
const NotificationService = require("../services/NotificationService");

// GET /api/notifications
const getNotifications = async (req, res) => {
  try {
    const notifs = await Notification.find({ employeId: req.user._id })
    //trie plus recent   
    .sort({ createdAt: -1 })
      .limit(30);
    res.json(notifs);
  } catch (err) {
    console.error("getNotifications:", err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// GET /api/notifications/non-lues
const getNonLues = async (req, res) => {
  try {
    const notifs = await Notification.find({
      employeId: req.user._id,
      lu: false,
    }).sort({ createdAt: -1 });
    res.json(notifs);
  } catch (err) {
    console.error("getNonLues:", err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// PATCH /api/notifications/:id/lu
const marquerLue = async (req, res) => {
  try {
    const notif = await Notification.findOneAndUpdate(
      { _id: req.params.id, employeId: req.user._id },
      { lu: true },
      { new: true },
    );
    if (!notif) {
      return res.status(404).json({ message: "Notification non trouvée" });
    }
    res.json(notif);
  } catch (err) {
    console.error("marquerLue:", err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// PATCH /api/notifications/tout-lire
const marquerToutesLues = async (req, res) => {
  try {
    await Notification.updateMany(
      { employeId: req.user._id, lu: false },
      { lu: true },
    );
    res.json({ message: "Toutes les notifications marquées comme lues" });
  } catch (err) {
    console.error("marquerToutesLues:", err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// DELETE /api/notifications/:id
const supprimerNotification = async (req, res) => {
  try {
    const notif = await Notification.findOneAndDelete({
      _id: req.params.id,
      employeId: req.user._id,
    });
    if (!notif) {
      return res.status(404).json({ message: "Notification non trouvée" });
    }
    res.json({ message: "Notification supprimée" });
  } catch (err) {
    console.error("supprimerNotification:", err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// DELETE /api/notifications
const supprimerToutes = async (req, res) => {
  try {
    await Notification.deleteMany({ employeId: req.user._id });
    res.json({ message: "Toutes les notifications supprimées" });
  } catch (err) {
    console.error("supprimerToutes:", err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

module.exports = {
  getNotifications,
  getNonLues,
  marquerLue,
  marquerToutesLues,
  supprimerNotification,
  supprimerToutes,
};
