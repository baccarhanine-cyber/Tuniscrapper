const express = require("express");
const router = express.Router();

const ExtractionController = require("../Controllers/ExtractionController");

// Route pour lancer une extraction
router.post("/lancer", ExtractionController.lancerExtraction);

// Route pour arrÃªter une extraction
router.post("/arreter/:id", ExtractionController.arreterExtraction);

//voi history
router.get("/history", ExtractionController.getHistorique);

module.exports = router;
