const jwt = require("jsonwebtoken");
const Account = require("../models/AccountModel");

// Middleware : protéger les routes (vérifier le JWT)
exports.protect = async (req, res, next) => {
  try {
    //variable de stockage JWT
    let token;

    // awal haja verifie kan token tb3ath header http wle
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];

      //sinon on cherche le token dans les cookies
    } else if (req.cookies && req.cookies.jwt) {
      //recuperihh mel cookie
      token = req.cookies.jwt;
    }

    //kan absent wle invalide yeb3ath message erreur
    if (!token || token === "loggedout") {
      return res.status(401).json({
        success: false,
        message: "Accès refusé. Veuillez vous connecter.",
      });
    }

    // Le JWT contient { id, role } où id = Account._id
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Charger le compte ET son profil utilisateur en une seule requête
    const account = await Account.findById(decoded.id).populate("user");

    if (!account) {
      return res.status(401).json({
        success: false,
        message: "Le compte associé à ce token n'existe plus.",
      });
    }

    const user = account.user;

    // L'état d'activation est maintenant porté par Account
    //empechiiii employé non activé d'accéder à l'api
    if (user.role === "employé" && !account.isActive) {
      return res.status(403).json({
        success: false,
        message: "Votre compte n'est pas encore activé.",
      });
    }

    // Attacher account ET user à la requête pour un accès facile dans les controllers
    req.account = account;
    req.user = user;
    next();
  } catch (error) {
    //token invalide ou expiré (systéme yaref choun tokens expiré w ydemoendii reconnexion)
    if (error.name === "JsonWebTokenError") {
      return res
        .status(401)
        .json({ success: false, message: "Token invalide." });
    }
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Token expiré. Veuillez vous reconnecter.",
      });
    }
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
};

// Middleware : restreindre l'accès à certains rôles
// Usage : authorize("admin", "chef de projet")
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Accès refusé. Ce contenu est réservé aux : ${roles.join(", ")}.`,
      });
    }
    next();
  };
};

// Middleware : admin uniquement
exports.adminOnly = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Accès refusé. Réservé à l'administrateur.",
    });
  }
  next();
};
