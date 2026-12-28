const mongoose = require("mongoose");

const AppelOffreSchema = new mongoose.Schema(
  {
    référence: { type: String, required: true, unique: true, index: true },
    description: { type: String, required: true },
    titre: { type: String },
    autre_titre: { type: String },

    dateDePublication: { type: Date, index: true },
    dateDébutDesSoumissions: { type: Date },
    dateExpération: { type: Date, index: true },
    dateOverturePlis: { type: Date },
    periodeDeValidité: { type: String },
    Avis: {
      type: String,
      enum: ["Appel d'offre", "avis consultation"],
      required: true,
      index: true,
    },
    NumeroConsultation: { type: String },
    source: { type: String, default: "tuneps", index: true },
    type: {
      type: String,
      default: "National",
      enum: ["National", "International"],
    },
    nature: { type: String, default: "Public", enum: ["Public", "Privé"] },
    promoteur: { type: String, index: true },
    retraitDecahierDecharges: { type: String, default: "Tuneps" },
    prixDeCahierDeCharges: { type: String },
    sourceDeFinancement: { type: String },
    TypeDeSourceDeFinancmenet: { type: String, default: "nationnale" },
    devise: { type: String },
    plusieursDevisOuNon: { type: Boolean, default: false },
    pays: { type: String, default: "tunisie" },
    region: { type: String },
    caution: { type: String },

    // Secteur principal
    secteur: { type: String, index: true },
    sous_secteur: { type: String },

    //  multi-secteurs (fy souret ma andah akthar mn secteur wahed )
    secteurs: [
      {
        secteur: { type: String },
        sous_secteur: { type: String },
      },
    ],

    confiance: {
      type: String,
      enum: ["haute", "moyenne", "faible", "nulle", null],
    },
    score_class: { type: Number },
    langue: { type: String, default: "fr" },
    correction_manuelle: { type: Boolean, default: false },
    date_class: { type: Date },
    statut_validation: {
      type: String,
      enum: ["en_attente", "validé", "rejeté"],
      default: "en_attente",
      index: true,
    },
    validatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    imageDeOffre: { type: String },
  },
  { timestamps: true },
);

// middleware pre save execute gbal ma ysajel
AppelOffreSchema.pre("save", function (next) {
  if (!this.titre) this.titre = this.description; // si titre absant yhot description comme titre
  next();
});

AppelOffreSchema.index({ source: 1, dateDePublication: -1 }); //1 ordre croissant -1 ordre décroissant
AppelOffreSchema.index({ Avis: 1, dateExpération: -1 });

const AppelOffre = mongoose.model("AppelOffre", AppelOffreSchema);
module.exports = AppelOffre;
