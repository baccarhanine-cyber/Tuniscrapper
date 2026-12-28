const mongoose = require("mongoose");

const secteurSchema = new mongoose.Schema(
  {
    nom: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: "" },
    sousSecteurs: [{ type: String, trim: true }],
    actif: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Secteur", secteurSchema);
