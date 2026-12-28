const Notification = require("../models/NotificationsModel");

//variable qui va stocker linstance socket io
let _io = null;

// Appeler une seule fois dans server.js après création de io recoit lobjet et le stocke
//maghir hedhy acune notif ne serait envoyé en temp reel
const init = (io) => {
  _io = io;
};

// Créer une notification et l'émettre en temps réel via Socket.io
const createNotification = async (employeId, type, message) => {
  try {
    const notif = await Notification.create({ employeId, type, message });

    //namel kima bit room ciblé lel employé haka ki yconnecti son propre room yalga notif
    if (_io) {
      _io.to(`employe_${employeId}`).emit("nouvelle_notification", notif);
    }

    return notif;
  } catch (err) {
    console.error("[NotificationService] Erreur création:", err.message);
    throw err;
  }
};

module.exports = { init, createNotification };
