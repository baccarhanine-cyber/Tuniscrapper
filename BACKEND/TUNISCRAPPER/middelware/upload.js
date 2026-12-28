const multer = require("multer");
const path = require("path");
const fs = require("fs");

//creation du chemin vers le dossier des avatars
const avatarDir = path.join(__dirname, "..", "uploads", "avatars");

//stockahe disque
const storage = multer.diskStorage({
  //definir le dossier ou stocker images
  destination: (req, file, cb) => {
    //if si dossier n'existe pas creer automatiquement le dossier
    if (!fs.existsSync(avatarDir)) fs.mkdirSync(avatarDir, { recursive: true });
    // envoie le chemin a multer pour stocker le fichier
    cb(null, avatarDir);
  },
  filename: (req, file, cb) => {
    //recuepere l'extension du fichier
    const ext = path.extname(file.originalname);
    //nom unique du fichier "avatar-618963229+686-9521.png" pour eviter conflits
    cb(null, `avatar-${req.user.id}-${Date.now()}${ext}`);
  },
});
//filtre les types autorisés
const fileFilter = (req, file, cb) => {
  //autorise uniquement les images
  if (file.mimetype.startsWith("image/")) cb(null, true);
  //refus autre fichiers
  else cb(new Error("Fichier doit être une image"), false);
};

module.exports = multer({
  storage,
  fileFilter,
  //limitouuu taille pour la protection du serveur
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});
