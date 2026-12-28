const express = require("express");
const router = express.Router();
const { cleanupAppelsOffre } = require("../services/CleanupService");

//juste besh ntestii w barra
// POST /api/admin/cleanup
router.post("/cleanup", async (req, res) => {
  try {
    const result = await cleanupAppelsOffre();
    res.json({
      message: "Cleanup exécuté avec succès",
      result,
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur cleanup", error: error.message });
  }
});

module.exports = router;
