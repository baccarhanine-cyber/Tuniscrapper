import { useState, useEffect, useRef } from "react";
import { Save, Camera } from "lucide-react";
import { useAuth } from "../AuthContext";
import { updateMe, uploadAvatar } from "../Services/ApiUser";
import { notify } from "../utils/notify";

const BASE_URL = "http://localhost:5000";

//pour normaliser lavatar qul que soit format
const resolveAvatarUrl = (avatar) => {
  if (!avatar) return null;

  if (typeof avatar === "string") {
    const normalizedAvatar = avatar.replace(/\\/g, "/").trim();

    if (!normalizedAvatar) return null;

    if (
      normalizedAvatar.startsWith("http://") ||
      normalizedAvatar.startsWith("https://")
    ) {
      return normalizedAvatar;
    }

    return normalizedAvatar.startsWith("/")
      ? `${BASE_URL}${normalizedAvatar}`
      : `${BASE_URL}/${normalizedAvatar}`;
  }

  //supporte plusieurs formats backend
  if (typeof avatar === "object") {
    return (
      resolveAvatarUrl(avatar.avatar) ||
      resolveAvatarUrl(avatar.url) ||
      resolveAvatarUrl(avatar.path) ||
      resolveAvatarUrl(avatar.secure_url) ||
      resolveAvatarUrl(avatar.avatarUrl) ||
      resolveAvatarUrl(avatar.profileImage) ||
      resolveAvatarUrl(avatar.filename)
    );
  }

  return null;
};

const extractUserPayload = (payload) => {
  if (!payload) return null;

  return payload.user || payload.data || payload;
};

const ModifierProfil = () => {
  const { user, setUser } = useAuth();
  const fileInputRef = useRef(null);

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "?";

  const [avatarPreview, setAvatarPreview] = useState(null);

  //indique erreur chargement image
  const [avatarError, setAvatarError] = useState(false);
  //sauvgarder profil
  const [loading, setLoading] = useState(false);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [phoneError, setPhoneError] = useState("");

  const [profile, setProfile] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    Ville: user?.Ville || "",
    avatar: user?.avatar || "",
  });

  //formulaire se met a jour
  useEffect(() => {
    if (user) {
      setProfile({
        name: user.name || "",
        email: user.email || "",
        phone: user.phone || "",
        Ville: user.Ville || "",
        avatar: user.avatar || "",
      });
    }
  }, [user]);

  useEffect(() => {
    setAvatarError(false);
  }, [avatarPreview, user?.avatar]);

  // Construire l'URL de l'avatar actuel, quel que soit le format renvoyé.
  //forcer navigateur a recharger image (date.now)
  const currentAvatar = resolveAvatarUrl(user?.avatar)
    ? `${resolveAvatarUrl(user?.avatar)}?t=${Date.now()}`
    : null;
  const handleChange = (field, value) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      notify.error("Veuillez choisir une image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify.error("L'image ne doit pas dépasser 5MB.");
      return;
    }

    // lire image localement avant unpload
    const reader = new FileReader();
    reader.onload = (ev) => setAvatarPreview(ev.target.result);
    //transforme image en base64
    reader.readAsDataURL(file);

    // Upload immédiat
    setAvatarLoading(true);
    try {
      //envoyer fichier mutipart/forms-data
      const formData = new FormData();
      formData.append("avatar", file);
      const res = await uploadAvatar(formData);
      const responseUser = extractUserPayload(res.data);
      const updatedUser = { ...user, ...responseUser };
      setUser(updatedUser);
      localStorage.setItem("user", JSON.stringify(updatedUser));
      notify.success("Photo de profil mise à jour !");
    } catch (err) {
      notify.error("Erreur lors de l'upload de la photo.");
      //user voit image instantanément
      setAvatarPreview(null);
    } finally {
      setAvatarLoading(false);
    }
  };

  //sauvgarder infoo profil
  const handleSave = async () => {
    //regex téléphone
    if (profile.phone && !/^[0-9+\s]{8,15}$/.test(profile.phone.trim())) {
      notify.error("Numéro de téléphone incorrect !");
      return;
    }
    setLoading(true);
    try {
      const res = await updateMe(profile);
      const responseUser = extractUserPayload(res.data);
      const updatedUser = responseUser ? { ...user, ...responseUser } : user;
      setUser(updatedUser);
      localStorage.setItem("user", JSON.stringify(updatedUser));
      notify.success("Profil mis à jour avec succès !");
    } catch (err) {
      notify.error(
        err?.response?.data?.message || "Erreur lors de la mise à jour.",
      );
    } finally {
      setLoading(false);
    }
  };

  // L'image à afficher  aperçu local  avatar serveur  initiales
  const displayAvatar = avatarError ? null : avatarPreview || currentAvatar;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="h-48 bg-gradient-to-r from-indigo-500 to-indigo-700 relative">
        <h1 className="absolute bottom-6 left-6 text-2xl font-bold text-white">
          Modifier le profil
        </h1>
      </div>

      {/* Avatar */}
      <div className="flex justify-center -mt-16 relative z-10">
        <div className="relative">
          {displayAvatar ? (
            <img
              src={displayAvatar}
              alt="avatar"
              //si image cassé fallback initials
              onError={() => setAvatarError(true)}
              className="w-32 h-32 rounded-full object-cover ring-4 ring-white shadow-lg"
            />
          ) : (
            <div className="w-32 h-32 rounded-full bg-indigo-500 flex items-center justify-center text-white text-3xl font-bold ring-4 ring-white shadow-lg">
              {initials}
            </div>
          )}

          {/* Bouton caméra */}
          <button
            onClick={() => fileInputRef.current.click()}
            disabled={avatarLoading}
            className="absolute bottom-1 right-1 p-2 rounded-full bg-indigo-600 text-white shadow-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
          >
            {avatarLoading ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Camera className="w-4 h-4" />
            )}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handlePhotoChange}
          />
        </div>
      </div>

      {/* Formulaire */}
      <div className="max-w-lg mx-auto px-4 pt-6 pb-10">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-5">
          {/* Nom complet */}
          <div className="space-y-1.5">
            <label className="text-sm text-gray-500 font-medium">
              Nom complet
            </label>
            <input
              type="text"
              value={profile.name}
              onChange={(e) => handleChange("name", e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-300 text-sm text-gray-800"
            />
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label className="text-sm text-gray-500 font-medium">Email</label>
            <input
              type="email"
              value={profile.email}
              onChange={(e) => handleChange("email", e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-300 text-sm text-gray-800"
            />
          </div>

          {/* Téléphone */}
          <div className="space-y-1.5">
            <label className="text-sm text-gray-500 font-medium">
              Téléphone
            </label>
            <input
              type="tel"
              value={profile.phone}
              onChange={(e) => {
                handleChange("phone", e.target.value);
                if (
                  e.target.value &&
                  !/^[0-9+\s]{8,15}$/.test(e.target.value.trim())
                ) {
                  setPhoneError("Numéro de téléphone incorrect !");
                } else {
                  setPhoneError("");
                }
              }}
              placeholder="+216 xx xxx xxx"
              className={`w-full px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 text-sm text-gray-800 transition-colors
                ${
                  phoneError
                    ? "border-red-400 focus:ring-red-300 bg-red-50"
                    : "border-gray-200 focus:ring-indigo-300"
                }`}
            />
            {phoneError && (
              <p className="text-xs text-red-500 mt-1">{phoneError}</p>
            )}
          </div>

          {/* Ville */}
          <div className="space-y-1.5">
            <label className="text-sm text-gray-500 font-medium">Ville</label>
            <input
              type="text"
              value={profile.Ville}
              onChange={(e) => handleChange("Ville", e.target.value)}
              placeholder="Tunis, Sfax..."
              className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-300 text-sm text-gray-800"
            />
          </div>

          {/* Bouton Enregistrer */}
          <button
            onClick={handleSave}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition-colors mt-2"
          >
            <Save className="w-4 h-4" />
            {loading ? "Enregistrement..." : "Enregistrer"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ModifierProfil;
