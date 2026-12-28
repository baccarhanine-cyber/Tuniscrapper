const AppelOffreModel = require("../models/AppelOffreModel");

module.exports.getOffresExtraction = async (req, res) => {
  const offres = await AppelOffreModel.find({ extractionId: req.params.id });
  try {
    res.json({ offresCount: offres.length, offres });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Erreur récupération offres", error: err.message });
  }
};
