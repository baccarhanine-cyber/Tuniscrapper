const express = require("express");
const router = express.Router();

// Import du contrôleur
const sourceWebController = require("../Controllers/SourceWebController");

// Route pour ajouter une source web (admin)
router.post("/ajouter", sourceWebController.ajouterSourceWeb);

module.exports = router;
