const mongoose = require("mongoose");

const SourceWebSchema = new mongoose.Schema({
  nom: String,
  UrlBase: String,
  type: { type: String, enum: ["APPEL_OFFRE", "CONSULTATION"] },
  isActive: { type: Boolean, default: true },
});

module.exports = mongoose.model("SourceWeb", SourceWebSchema);
