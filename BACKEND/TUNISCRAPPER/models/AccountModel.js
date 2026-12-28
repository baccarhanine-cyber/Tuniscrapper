const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const accountSchema = new mongoose.Schema(
  {
    //chaque compte posséde un profil utilisateur
    // Lien vers le profil utilisateur
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    email: {
      type: String,
      required: [true, "L'email est obligatoire"],
      unique: true,
      lowercase: true,
      //supprime les espaces inutiles
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Format email invalide"],
    },

    password: {
      type: String,
      required: [true, "Le mot de passe est obligatoire"],
      minlength: [12, "Le mot de passe doit contenir au moins 12 caractères"],
      //le mot de passe ne sera pas retourné dans les requetes pour la sécurité
      select: false,
    },
    isActive: {
      type: Boolean,
      //par defaut désactivé jusqu'à ce que l'utilisateur active son compte via le lien d'activation envoyé par email
      default: false,
    },

    // Token d'activation par email
    activationToken: { type: String, select: false },
    activationTokenExpires: { type: Date, select: false },

    // Code de réinitialisation mot de passe (6 chiffres)
    resetCode: { type: String, select: false },
    resetCodeExpires: { type: Date, select: false },

    // Sécurité : tentatives de connexion échouées (protection contre attaque brutes force)
    loginAttempts: { type: Number, default: 0, select: false },
    lockUntil: { type: Date, select: false },
  },
  {
    //ajoute automatique createdAt et updatedAt pour suivre la création et les modifications du compte
    timestamps: true,
  },
);

//  Validation du format mot de passe
const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/;

// Hash du mot de passe avant save
accountSchema.pre("save", async function () {
  //evite hashache marra okhra
  if (!this.isModified("password")) return;
  //test format mot de passe avant de le hashé
  if (!passwordRegex.test(this.password)) {
    throw new Error(
      "Le mot de passe doit contenir au moins une majuscule, un chiffre et un caractère spécial (@$!%*?&)",
    );
  }
  //hash mot de passe
  //12 yani salt rounds plus eleve = plus securisee mais plut lent
  this.password = await bcrypt.hash(this.password, 12);
});

// Méthodes

// Comparer le mot de passe bel hashé
accountSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Générer un token d'activation
accountSchema.methods.generateActivationToken = function () {
  // crypto.randomBytes(32) génère un token aléatoire de 32 octets (64 caractères hexadécimaux)
  const token = crypto.randomBytes(32).toString("hex");
  this.activationToken = crypto
    .createHash("sha256") //rehasher token
    .update(token)
    .digest("hex");
  this.activationTokenExpires = Date.now() + 24 * 60 * 60 * 1000; // 24h
  return token;
};

// Vérifier si le compte est verrouillé
accountSchema.methods.isLocked = function () {
  return this.lockUntil && this.lockUntil > Date.now();
};

// Incrémenter les tentatives échouées
accountSchema.methods.incrementLoginAttempts = async function () {
  const MAX_ATTEMPTS = 5; //5 essaie maximum
  const LOCK_TIME = 30 * 60 * 1000; // 30 minutes

  // Si le verrou a expiré, réinitialiser
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $set: { loginAttempts: 1 },
      $unset: { lockUntil: 1 },
    });
  }

  const update = { $inc: { loginAttempts: 1 } }; // mongodb incrémente automatiqement

  if (this.loginAttempts + 1 >= MAX_ATTEMPTS && !this.isLocked()) {
    update.$set = { lockUntil: Date.now() + LOCK_TIME }; //verrouillage compte (bloque le compte)
  }

  return this.updateOne(update);
};

const Account = mongoose.model("Account", accountSchema); //creation modele
module.exports = Account;
