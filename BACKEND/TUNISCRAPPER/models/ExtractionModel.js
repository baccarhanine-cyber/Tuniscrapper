const mongoose = require("mongoose");

const ExtractionSchema = new mongoose.Schema({
  datedebut: Date,
  datefin: Date,
  statut: { type: String, enum: ["EN_COURS", "ARRETEE", "TERMINEE", "ERREUR"] },
  nbArticlesExtraits: Number,
  logErreur: String,

  sourceWebId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "SourceWeb",
    required: true,
  },
});
const Extraction = mongoose.model("Extraction", ExtractionSchema);
module.exports = Extraction;
