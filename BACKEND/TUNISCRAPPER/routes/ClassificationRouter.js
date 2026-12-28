const express = require("express");
const router = express.Router();
const ctrl = require("../Controllers/ClassificationController");

//  Bouton classifier un AO par ID
// POST /classification/classifier/:id
router.post("/classifier/:id", ctrl.classifierParId);

//  Classifier un texte libre
// POST /classification/classifier
router.post("/classifier", ctrl.classifierTexte);

// Bouton correction manuelle
// PUT /classification/corriger/:id
router.put("/corriger/:id", ctrl.corrigerClassification);

// Liste secteurs pour dropdown
// GET /classification/secteurs
router.get("/secteurs", ctrl.getSecteurs);

// Classifier tous les AO en batch
// POST /classification/batch
router.post("/batch", ctrl.classifierBatch);

// Health check Flask
//njareb flash fy postman y5dm wle 
// GET /classification/health
router.get("/health", ctrl.health);

router.get("/classes", ctrl.getAOsClasses);
router.put("/valider/:id", ctrl.validerAO);
router.delete("/supprimer/:id", ctrl.supprimerAO);

router.delete("/supprimer-selection", ctrl.supprimerParIds);
module.exports = router;
