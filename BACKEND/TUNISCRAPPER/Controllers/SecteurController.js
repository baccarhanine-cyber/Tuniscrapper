const Secteur = require("../models/Secteur");

// GET /secteurs  tous les secteurs
exports.getSecteurs = async (req, res) => {
  try {
    const secteurs = await Secteur.find({ actif: true }).sort("nom");
    res.json(secteurs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /secteurs créer un secteur
exports.creerSecteur = async (req, res) => {
  try {
    const { nom, description, sousSecteurs } = req.body;
    if (!nom) return res.status(400).json({ error: "nom requis" });

    const secteur = await Secteur.create({
      nom,
      description,
      sousSecteurs: sousSecteurs || [],
    });
    res.status(201).json(secteur);
  } catch (err) {
    if (err.code === 11000)
      return res.status(400).json({ error: "Ce secteur existe déjà" });
    res.status(500).json({ error: err.message });
  }
};

// PUT /secteurs/:id  modifier
exports.modifierSecteur = async (req, res) => {
  try {
    const { nom, description, sousSecteurs } = req.body;
    const secteur = await Secteur.findByIdAndUpdate(
      req.params.id,
      { nom, description, sousSecteurs },
      { new: true, runValidators: true },
    );
    if (!secteur) return res.status(404).json({ error: "Secteur non trouvé" });
    res.json(secteur);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE /secteurs/:id supprimer (soft delete)
exports.supprimerSecteur = async (req, res) => {
  try {
    await Secteur.findByIdAndUpdate(req.params.id, { actif: false });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
