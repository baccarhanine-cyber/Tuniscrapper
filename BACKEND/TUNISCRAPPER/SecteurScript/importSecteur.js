// scripts/importSecteurs.js
const mongoose = require("mongoose");
const axios = require("axios");
const Secteur = require("../models/Secteur");

const MONGO_URI =
  "mongodb+srv://baccarhanine_db_user:vXCwemP0y83fLcNB@cluster0.qezichc.mongodb.net/test";

async function importer() {
  await mongoose.connect(MONGO_URI);
  console.log("Connecté MongoDB");

  const { data } = await axios.get("http://localhost:5001/api/secteurs");
  const { secteurs, sous_secteurs } = data;

  for (const nom of secteurs) {
    await Secteur.findOneAndUpdate(
      { nom },
      { nom, sousSecteurs: sous_secteurs[nom] || [] },
      { upsert: true, new: true },
    );
    console.log("ok", nom);
  }

  console.log(`\n${secteurs.length} secteurs importés`);
  process.exit(0);
}

importer().catch(console.error);

