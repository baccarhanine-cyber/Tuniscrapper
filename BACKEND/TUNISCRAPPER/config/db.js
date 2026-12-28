const mongoose = require("mongoose");
const User = require("../models/UserModel");

// nettoyer les anciens index de la base de donnees afin d'eviter les conflits
const dropLegacyUserEmailIndex = async () => {
  try {
    //recuperer tous les index de la collection users
    const indexes = await User.collection.indexes();

    // verifier si l'index email_1 existe et le supprimer s'il existe
    const hasLegacyEmailIndex = indexes.some(
      (index) => index.name === "email_1",
    );

    if (hasLegacyEmailIndex) {
      await User.collection.dropIndex("email_1");
      console.log("legacy users.email_1 index dropped");
    }
  } catch (error) {
    if (error.codeName !== "NamespaceNotFound") {
      console.log("error dropping legacy users email index", error);
    }
  }
};

// connexion mongodb
module.exports.connectToMongoDb = async () => {
  mongoose.set("strictQuery", false);
  mongoose
    .connect(process.env.url_db)
    .then(async () => {
      console.log("connect to db");
      await dropLegacyUserEmailIndex();
    })
    .catch((error) => {
      console.log("error connecting to db", error);
    });
};
