const express = require("express");
const router = express.Router();
const { protect } = require("../middelware/Authmiddleware");
const {
  getNotifications,
  getNonLues,
  marquerLue,
  marquerToutesLues,
  supprimerNotification,
  supprimerToutes,
} = require("../Controllers/NotificationController");

// Toutes les routes nécessitent d'être authentifié
router.use(protect);

//  Lecture 
router.get("/", getNotifications); // GET  /api/notifications
router.get("/non-lues", getNonLues); // GET  /api/notifications/non-lues

// Marquer comme lu 
router.patch("/tout-lire", marquerToutesLues); // PATCH /api/notifications/tout-lire
router.patch("/:id/lu", marquerLue); // PATCH /api/notifications/:id/lu

//Suppression 
router.delete("/", supprimerToutes); // DELETE /api/notifications
router.delete("/:id", supprimerNotification); // DELETE /api/notifications/:id

module.exports = router;
