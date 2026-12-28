const express = require("express");
const router = express.Router();
const AppelOffre = require("../models/AppelOffreModel");

router.get("/", async (req, res) => {
  try {
    const data = await AppelOffre.find().sort({ dateDePublication: -1 }).lean(); // lean() retourne les objets JS purs avec TOUS les champs MongoDB
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: "Erreur", error: err.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const data = await AppelOffre.findById(req.params.id).lean();
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: "Erreur", error: err.message });
  }
});

module.exports = router;
