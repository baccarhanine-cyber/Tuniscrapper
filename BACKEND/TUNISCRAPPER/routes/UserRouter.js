const express = require("express");
const router = express.Router();

const {
  register,
  login,
  logout,
  activateAccount,
  resendActivation,
  forgotPassword,
  resetPassword,
  getMe,
  createAdmin,
} = require("../Controllers/UserController");
const upload = require("../middelware/upload");
const { uploadAvatar } = require("../Controllers/UserController");

const { protect, authorize } = require("../middelware/Authmiddleware");
const { verifyResetCode } = require("../Controllers/UserController");
const {
  getAllUsers,
  toggleActiveUser,
} = require("../Controllers/UserController");

const { updateMe } = require("../Controllers/UserController");

// Routes publiques

// Inscription (employé uniquement)
// POST /auth/register
// Body: { name, email, password, confirmPassword }
router.post("/register", register);

// Connexion (tous les rôles : employé, chef de projet, admin)
// POST /auth/login
// Body: { email, password }
router.post("/login", login);

// Activation du compte via le lien email
// GET /auth/activate/:token
router.get("/activate/:token", activateAccount);

// Renvoyer l'email d'activation
// POST /auth/resend-activation
// Body: { email }
router.post("/resend-activation", resendActivation);

// Mot de passe oublié
// POST /auth/forgot-password
// Body: { email }
router.post("/forgot-password", forgotPassword);

// Réinitialiser le mot de passe
// PATCH /auth/reset-password/:token
// Body: { password, confirmPassword }
router.patch("/reset-password/:token", resetPassword);
// Upload avatar
router.post("/upload-avatar", protect, upload.single("avatar"), uploadAvatar);

//  Routes privées (JWT requis)

// Déconnexion
// POST /auth/logout
router.post("/logout", logout);

// Obtenir le profil de l'utilisateur connecté
// GET /auth/me
router.get("/me", protect, getMe);

router.patch("/Profil", protect, updateMe);

// Vérifier le code reçu par email
// POST /auth/verify-reset-code
// Body: { email, code }
router.post("/verify-reset-code", verifyResetCode);

// Reset password modifié  Body: { email, code, password, confirmPassword }
// PATCH /auth/reset-password (plus de :token)
router.patch("/reset-password", resetPassword);

// GET tous les utilisateurs (admin uniquement)
router.get("/user", getAllUsers);

// Activer / désactiver un utilisateur (admin uniquement)
router.patch("/users/:id/toggle-Active", protect, toggleActiveUser);
// Ajouter un admin (chef de projet uniquement)
router.post("/admins", protect, authorize("chef de projet"), createAdmin);
module.exports = router;
