const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const User = require("../models/UserModel");
const Account = require("../models/AccountModel");
const {
  sendActivationEmail,
  sendResetPasswordEmail,
  sendResetCodeEmail,
} = require("../config/Email");

// Utilitaire : générer un JWT
const signToken = (accountId, role) => {
  return jwt.sign({ id: accountId, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

// sendTokenResponse reçoit (user, account, ...) et utilise les deux
const sendTokenResponse = (
  user,
  account,
  statusCode,
  res,
  message = "Succès",
) => {
  //creation token
  const token = signToken(account._id, user.role);

  const cookieOptions = {
    expires: new Date(
      Date.now() +
        (process.env.JWT_COOKIE_EXPIRES_IN || 7) * 24 * 60 * 60 * 1000,
    ),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  };
  //cree cookie securisé
  res.cookie("jwt", token, cookieOptions);

  //retour user connecté
  res.status(statusCode).json({
    success: true,
    message,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: account.email,
      role: user.role,
      isActive: account.isActive,
      phone: user.phone,
      Ville: user.Ville,
      avatar: user.avatar,
    },
  });
};

//inscription pour employé
exports.register = async (req, res) => {
  try {
    const { name, email, password, confirmPassword } = req.body;

    const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        success: false,
        message:
          "Le mot de passe doit contenir au moins une majuscule, un chiffre et un caractère spécial (@$!%*?&)",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Les mots de passe ne correspondent pas",
      });
    }

    //  vérifier email dans Account
    const existingAccount = await Account.findOne({
      email: email.toLowerCase(),
    });
    if (existingAccount) {
      return res.status(409).json({
        success: false,
        message: "Un compte avec cet email existe déjà",
      });
    }

    const user = new User({
      name,
      role: "employé",
    });
    await user.save();

    const account = new Account({
      user: user._id,
      email,
      password,
      isActive: false,
    });

    // generateActivationToken est sur Account
    const activationToken = account.generateActivationToken();
    await account.save();

    try {
      await sendActivationEmail(
        { name: user.name, email: account.email },
        activationToken,
      );
    } catch (emailError) {
      await Account.findByIdAndDelete(account._id);
      await User.findByIdAndDelete(user._id);
      console.error("Erreur envoi email :", emailError);
      return res.status(500).json({
        success: false,
        message:
          "Erreur lors de l'envoi de l'email d'activation. Veuillez réessayer.",
      });
    }

    res.status(201).json({
      success: true,
      message: `Compte créé ! Un email d'activation a été envoyé à ${account.email}. Veuillez vérifier votre boîte mail.`,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res
        .status(400)
        .json({ success: false, message: messages.join(". ") });
    }
    console.error("Erreur register :", error);
    res
      .status(500)
      .json({ success: false, message: "Erreur serveur. Veuillez réessayer." });
  }
};

//activation compte
exports.activateAccount = async (req, res) => {
  try {
    const hashedToken = crypto
      .createHash("sha256")
      .update(req.params.token)
      .digest("hex");

    const account = await Account.findOne({
      activationToken: hashedToken,
    }).select("+activationToken +activationTokenExpires");

    if (account) {
      if (account.activationTokenExpires < Date.now()) {
        return res
          .status(400)
          .json({ success: false, message: "Token expiré" });
      }

      account.isActive = true;
      //suppression token pour empecher reutilisation
      account.activationToken = undefined;
      account.activationTokenExpires = undefined;
      await account.save({ validateBeforeSave: false });

      return res
        .status(200)
        .json({ success: true, message: "Compte activé avec succès" });
    }

    // alreadyActiveAccount vérifie s'il existe un compte déjà actif sans token (cas où le token a été utilisé ou n'existait pas)
    const alreadyActiveAccount = await Account.findOne({
      activationToken: { $exists: false },
      isActive: true,
    });

    if (alreadyActiveAccount) {
      return res
        .status(200)
        .json({ success: true, message: "Compte déjà activé" });
    }

    return res.status(400).json({
      success: false,
      message:
        "Token d'activation invalide ou expiré. Veuillez demander un nouvel email.",
    });
  } catch (error) {
    console.error("Erreur activation :", error);
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
};

//login

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Veuillez fournir un email et un mot de passe",
      });
    }

    const account = await Account.findOne({ email: email.toLowerCase() })
      .select("+password +loginAttempts +lockUntil")
      //recupere donneee
      .populate("user");

    if (!account) {
      return res
        .status(401)
        .json({ success: false, message: "Email ou mot de passe incorrect" });
    }

    const user = account.user;
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Profil utilisateur introuvable pour ce compte.",
      });
    }

    if (account.isLocked()) {
      const minutesLeft = Math.ceil((account.lockUntil - Date.now()) / 60000);
      return res.status(423).json({
        success: false,
        message: `Compte temporairement verrouillé. Réessayez dans ${minutesLeft} minute(s).`,
      });
    }

    if (!account.isActive && user.role !== "employé") {
      return res.status(403).json({
        success: false,
        message: "Votre compte a été suspendu. Contactez l'administrateur.",
      });
    }

    const isPasswordCorrect = await account.comparePassword(password);
    if (!isPasswordCorrect) {
      await account.incrementLoginAttempts();
      return res
        .status(401)
        .json({ success: false, message: "Email ou mot de passe incorrect" });
    }

    if (user.role === "employé" && !account.isActive) {
      return res.status(403).json({
        success: false,
        message:
          "Votre compte n'est pas encore activé. Veuillez vérifier votre boîte mail.",
        needsActivation: true,
      });
    }

    if (account.loginAttempts > 0) {
      await account.updateOne({
        $set: { loginAttempts: 0 },
        $unset: { lockUntil: 1 },
      });
    }

    //  Appel correct avec (user, account, ...)
    sendTokenResponse(user, account, 200, res, "Connexion réussie");
  } catch (error) {
    console.error("ERREUR LOGIN DÉTAILLÉE :", error);
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
};

//deconnexion

exports.logout = (req, res) => {
  //vrai token est remplacé
  res.cookie("jwt", "loggedout", {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true,
  });
  res.status(200).json({ success: true, message: "Déconnecté avec succès" });
};

//envoie email activation
exports.resendActivation = async (req, res) => {
  try {
    const { email } = req.body;

    const account = await Account.findOne({ email: email.toLowerCase() })
      .select("+activationToken +activationTokenExpires")
      .populate("user");

    if (!account) {
      return res.status(200).json({
        success: true,
        message:
          "Si cet email existe dans notre système, un email d'activation vous a été envoyé.",
      });
    }

    if (account.isActive) {
      return res
        .status(400)
        .json({ success: false, message: "Ce compte est déjà activé." });
    }

    const activationToken = account.generateActivationToken();
    await account.save({ validateBeforeSave: false });
    await sendActivationEmail(
      { name: account.user.name, email: account.email },
      activationToken,
    );

    res.status(200).json({
      success: true,
      message: "Email d'activation renvoyé avec succès.",
    });
  } catch (error) {
    console.error("Erreur resend activation :", error);
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
};

//reset passwaord pour tout user avec mailing
exports.forgotPassword = async (req, res) => {
  try {
    const account = await Account.findOne({
      email: req.body.email?.toLowerCase(),
    })
      .select("+resetCode +resetCodeExpires")
      .populate("user");

    const genericResponse = {
      success: true,
      message: "Si cet email est enregistré, vous recevrez un code.",
    };

    if (!account) return res.status(200).json(genericResponse);

    //genere code apres sauvgade code apres sauvgarde expiration apres envoie email
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    account.resetCode = code;
    account.resetCodeExpires = Date.now() + 15 * 60 * 1000;
    await account.save({ validateBeforeSave: false });

    try {
      await sendResetCodeEmail(
        {
          email: account.email,
          name: account.user?.name || "utilisateur",
        },
        code,
      );
    } catch (emailError) {
      account.resetCode = undefined;
      account.resetCodeExpires = undefined;
      await account.save({ validateBeforeSave: false });
      return res.status(500).json({
        success: false,
        message: "Erreur lors de l'envoi de l'email.",
      });
    }

    res.status(200).json(genericResponse);
  } catch (error) {
    console.error("Erreur forgot password :", error);
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
};

//verification code et reset password avec code
exports.verifyResetCode = async (req, res) => {
  try {
    const { email, code } = req.body;

    const account = await Account.findOne({
      email: email?.toLowerCase(),
    }).select("+resetCode +resetCodeExpires");

    if (!account || !account.resetCode) {
      return res
        .status(400)
        .json({ success: false, message: "Code invalide." });
    }

    if (account.resetCodeExpires < Date.now()) {
      return res.status(400).json({ success: false, message: "Code expiré." });
    }

    if (account.resetCode !== code) {
      return res
        .status(400)
        .json({ success: false, message: "Code incorrect." });
    }

    res.status(200).json({ success: true, message: "Code valide." });
  } catch (error) {
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
};

//modification passwoard
exports.resetPassword = async (req, res) => {
  try {
    const { email, code, password, confirmPassword } = req.body;

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Les mots de passe ne correspondent pas",
      });
    }

    const account = await Account.findOne({
      email: email?.toLowerCase(),
    }).select("+resetCode +resetCodeExpires");

    if (!account || !account.resetCode || account.resetCode !== code) {
      return res
        .status(400)
        .json({ success: false, message: "Code invalide." });
    }

    if (account.resetCodeExpires < Date.now()) {
      return res.status(400).json({ success: false, message: "Code expiré." });
    }

    account.password = password;
    account.resetCode = undefined;
    account.resetCodeExpires = undefined;
    await account.save();

    res
      .status(200)
      .json({ success: true, message: "Mot de passe modifié avec succès." });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res
        .status(400)
        .json({ success: false, message: messages.join(". ") });
    }
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
};

//Retourner profil utilisateur connecte (nstha9ha lel profile)
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "Utilisateur non trouvé" });
    }
    const account = await Account.findOne({ user: user._id });
    res.status(200).json({
      ...user.toObject(),
      email: account?.email,
      isActive: account?.isActive,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find({
      role: { $in: ["employé", "admin", "chef de projet"] },
    });
    const accounts = await Account.find({
      user: { $in: users.map((user) => user._id) },
    }).select("user email isActive");

    //pour optimisatiopn acces rapide recheche compte au lieu de faire boucle
    const accountMap = new Map(
      accounts.map((account) => [account.user.toString(), account]),
    );

    const formattedUsers = users.map((user) => {
      const account = accountMap.get(user._id.toString());
      return {
        ...user.toObject(),
        email: account?.email,
        isActive: account?.isActive,
      };
    });

    res.status(200).json({ success: true, users: formattedUsers });
  } catch (error) {
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
};

// Activer / désactiver un utilisateur

exports.toggleActiveUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "Utilisateur introuvable." });

    const account = await Account.findOne({ user: user._id });
    if (!account)
      return res
        .status(404)
        .json({ success: false, message: "Compte introuvable." });

    account.isActive = !account.isActive;
    await account.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      message: account.isActive
        ? "Compte activé avec succès."
        : "Compte désactivé avec succès.",
      user,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
};

//modification profil (updateMe)
exports.updateMe = async (req, res) => {
  try {
    if (req.body.password) {
      return res.status(400).json({
        success: false,
        message: "Cette route n'est pas pour changer le mot de passe.",
      });
    }

    const { name, email, phone, Ville, avatar } = req.body;

    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      { name, phone, Ville, avatar },
      { new: true, runValidators: true },
    );

    let updatedAccount = await Account.findOne({ user: req.user.id });
    if (email && updatedAccount) {
      updatedAccount.email = email;
      await updatedAccount.save({ validateBeforeSave: false });
    }

    res.status(200).json({
      success: true,
      message: "Profil mis à jour avec succès.",
      user: {
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedAccount.email,
        role: updatedUser.role,
        isActive: updatedAccount.isActive,
        phone: updatedUser.phone,
        Ville: updatedUser.Ville,
        avatar: updatedUser.avatar,
      },
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res
        .status(400)
        .json({ success: false, message: messages.join(". ") });
    }
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
};

//Ajout admin
exports.createAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ success: false, message: "Tous les champs sont requis." });
    }

    const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        success: false,
        message:
          "Le mot de passe doit contenir au moins une majuscule, un chiffre et un caractère spécial (@$!%*?&)",
      });
    }

    const existing = await Account.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Un compte avec cet email existe déjà.",
      });
    }

    const admin = new User({ name, role: "admin" });
    await admin.save();

    const account = await Account.create({
      user: admin._id,
      email,
      password,
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: "Compte admin créé avec succès.",
      user: {
        _id: admin._id,
        name: admin.name,
        email: account.email,
        role: admin.role,
        isActive: account.isActive,
      },
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res
        .status(400)
        .json({ success: false, message: messages.join(". ") });
    }
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
};

//bsh y7ot taswira w ybadelha fi profil
exports.uploadAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, message: "Aucun fichier envoyé." });
    }

    const avatarUrl = `/uploads/avatars/${req.file.filename}`;

    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      { avatar: avatarUrl },
      { new: true },
    );
    const account = await Account.findOne({ user: req.user.id });

    res.status(200).json({
      success: true,
      message: "Photo mise à jour.",
      user: {
        id: updatedUser._id,
        name: updatedUser.name,
        email: account.email,
        role: updatedUser.role,
        isActive: account.isActive,
        phone: updatedUser.phone,
        Ville: updatedUser.Ville,
        avatar: updatedUser.avatar,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
};
