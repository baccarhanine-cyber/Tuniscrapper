const express = require("express");
const router = express.Router();
const tunepsController = require("../Controllers/tunepsController");

router.post("/import/appels", tunepsController.importAppelsOffres);

router.post("/import/consultations", tunepsController.importConsultations);

router.post("/import/all", tunepsController.importAll);

router.get("/stats", tunepsController.getStats);

router.get("/all", tunepsController.getAllOffres);

router.get("/:id", tunepsController.getOffreById);

module.exports = router;
