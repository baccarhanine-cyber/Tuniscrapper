// routes/secteurRoutes.js
const express = require("express");
const router = express.Router();
const ctrl = require("../Controllers/SecteurController");

router.get("/", ctrl.getSecteurs);
router.post("/", ctrl.creerSecteur);
router.put("/:id", ctrl.modifierSecteur);
router.delete("/:id", ctrl.supprimerSecteur);

module.exports = router;
