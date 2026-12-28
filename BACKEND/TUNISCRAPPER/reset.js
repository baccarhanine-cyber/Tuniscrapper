const mongoose = require("mongoose");
const User = require("./models/UserModel");
const Account = require("./models/AccountModel");
require("dotenv").config();

//script initialisation de base de donne reset.js

//suppression d'un ancien indexe pour eviter conflits eviter erreurs du duplication email et nettoyage du base
const dropLegacyUserEmailIndex = async () => {
  try {
    const indexes = await User.collection.indexes();
    const hasLegacyEmailIndex = indexes.some(
      (index) => index.name === "email_1",
    );

    if (hasLegacyEmailIndex) {
      await User.collection.dropIndex("email_1");
      console.log("Ancien index users.email_1 supprime.");
    }
  } catch (error) {
    if (error.codeName !== "NamespaceNotFound") {
      throw error;
    }
  }
};

//definition des comptes admin et chef
const seedUsers = [
  {
    name: "Admin",
    role: "admin",
    email: "admin@company.com",
    password: "Admin@123456789",
    isActive: true,
  },
  {
    name: "Chef de Projet",
    role: "chef de projet",
    email: "chef@company.com",
    password: "Chef@123456789",
    isActive: true,
  },
];

//fonction principale du remplit du base
const seed = async () => {
  await mongoose.connect(process.env.url_db);
  console.log("Connecte a MongoDB");
  await dropLegacyUserEmailIndex();

  for (const userData of seedUsers) {
    const existingAccount = await Account.findOne({ email: userData.email });
    if (existingAccount) {
      console.log(`${userData.email} existe deja, ignore.`);
      continue;
    }

    const user = new User({
      name: userData.name,
      role: userData.role,
    });
    await user.save();

    const account = new Account({
      user: user._id,
      email: userData.email,
      password: userData.password,
      isActive: userData.isActive,
    });
    await account.save();

    console.log(`${userData.role} cree : ${userData.email}`);
  }

  await mongoose.disconnect();
  console.log("Termine.");
};

//executions lancement script et gestion erreur
seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
