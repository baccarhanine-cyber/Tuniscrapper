import { useState } from "react";
import {
  forgotPassword,
  verifyResetCode,
  resetPassword,
} from "../Services/ApiUser";

function EyeIcon({ show, toggle }) {
  return (
    <button
      type="button"
      onClick={toggle}
      className="text-gray-400 hover:text-gray-600 ml-2 flex-shrink-0"
    >
      {show ? (
        // Mot de passe visible  afficher oeil normal (pour cacher)
        <svg
          className="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
          />
        </svg>
      ) : (
        // Mot de passe caché  afficher oeil barré (pour montrer)
        <svg
          className="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 4.411m0 0L21 21"
          />
        </svg>
      )}
    </button>
  );
}

export default function ForgotPasswordModal({ onClose }) {
  // 3 étapes : "email"  "code"  "password"
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState(["", "", "", "", "", ""]); //kol case chiffre
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Gestion input code (6 cases)
  //kil3ada regex accepte uniquement chiffre
  const handleCodeChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newCode = [...code];
    newCode[index] = value.slice(-1);
    setCode(newCode);
    // Auto focus next
    if (value && index < 5) {
      //curseur passe automatiquement case suivante
      document.getElementById(`code-${index + 1}`)?.focus();
    }
  };

  const handleCodeKeyDown = (index, e) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      document.getElementById(`code-${index - 1}`)?.focus();
    }
  };

  //ki name coller code remplissage automatique
  const handleCodePaste = (e) => {
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (pasted.length === 6) {
      setCode(pasted.split(""));
      document.getElementById("code-5")?.focus();
    }
  };

  // Étape 1 —envoyer email
  const handleSendEmail = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await forgotPassword(email);
      setStep("code");
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'envoi.");
    } finally {
      setLoading(false);
    }
  };

  // Étape 2 vérifier code
  const handleVerifyCode = async (e) => {
    e.preventDefault();
    setError("");
    const fullCode = code.join("");
    if (fullCode.length < 6) return setError("Entrez les 6 chiffres du code.");
    setLoading(true);
    try {
      await verifyResetCode(email, fullCode);
      setStep("password");
    } catch (err) {
      setError(err.response?.data?.message || "Code incorrect.");
    } finally {
      setLoading(false);
    }
  };

  // Étape 3 —nouveau mot de passe
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    if (password !== confirmPassword)
      return setError("Les mots de passe ne correspondent pas.");
    setLoading(true);
    try {
      await resetPassword(email, code.join(""), password, confirmPassword);

      setSuccess(true);
    } catch (err) {
      setError(
        err.response?.data?.message || "Erreur lors de la réinitialisation.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    //fixed inse-0 yanii overaly plei ecran w backkkdrop blur mentali flous
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
        {/* Header indigo */}
        <div className="bg-indigo-600 px-8 py-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Icône selon étape */}
            {step === "email" && (
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
                />
              </svg>
            )}
            {step === "code" && (
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25H4.5a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5H4.5a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
                />
              </svg>
            )}
            {step === "password" && (
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z"
                />
              </svg>
            )}
            <h2 className="text-white font-bold text-lg">
              {step === "email" && "Mot de passe oublié"}
              {step === "code" && "Vérification du code"}
              {step === "password" && "Nouveau mot de passe"}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-white/70 hover:text-white transition"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Indicateur d'étapes */}
        <div className="flex items-center justify-center gap-2 px-8 pt-5">
          {["email", "code", "password"].map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                  step === s
                    ? "bg-indigo-600 text-white"
                    : ["email", "code", "password"].indexOf(step) > i
                      ? "bg-indigo-100 text-indigo-600"
                      : "bg-gray-100 text-gray-400"
                }`}
              >
                {["email", "code", "password"].indexOf(step) > i ? (
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={3}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M4.5 12.75l6 6 9-13.5"
                    />
                  </svg>
                ) : (
                  i + 1
                )}
              </div>
              {i < 2 && (
                <div
                  className={`w-10 h-0.5 ${["email", "code", "password"].indexOf(step) > i ? "bg-indigo-300" : "bg-gray-200"}`}
                />
              )}
            </div>
          ))}
        </div>

        <div className="px-8 pb-8 pt-4">
          {/* Message erreur */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-xl mb-4">
              {error}
            </div>
          )}

          {/*  Succès */}
          {success ? (
            <div className="flex flex-col items-center gap-4 py-6 text-center">
              <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
                <svg
                  className="w-8 h-8 text-green-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4.5 12.75l6 6 9-13.5"
                  />
                </svg>
              </div>
              <div>
                <p className="text-gray-800 font-bold text-lg">
                  Mot de passe modifié !
                </p>
                <p className="text-gray-500 text-sm mt-1">
                  Vous pouvez maintenant vous connecter.
                </p>
              </div>
              <button
                onClick={onClose}
                className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold hover:bg-indigo-700 transition mt-2"
              >
                Retour à la connexion
              </button>
            </div>
          ) : step === "email" ? (
            /*  ÉTAPE 1 : Email */
            <form onSubmit={handleSendEmail} className="space-y-4 mt-2">
              <p className="text-gray-500 text-sm">
                Entrez votre adresse email et nous vous enverrons un code de
                vérification.
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">
                  Email
                </label>
                <div className="flex items-center bg-gray-100 rounded-xl px-4">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-transparent py-3 outline-none text-gray-800"
                    placeholder="Votre adresse email"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold hover:bg-indigo-700 transition disabled:opacity-60"
              >
                {loading ? "Envoi en cours..." : "Envoyer le code"}
              </button>
            </form>
          ) : step === "code" ? (
            /*  ÉTAPE 2 : Code */
            <form onSubmit={handleVerifyCode} className="space-y-5 mt-2">
              <p className="text-gray-500 text-sm">
                Un code à 6 chiffres a été envoyé à{" "}
                <span className="font-semibold text-indigo-600">{email}</span>.
                Il expire dans 15 minutes.
              </p>

              {/* 6 cases code */}
              <div
                className="flex justify-center gap-2"
                onPaste={handleCodePaste}
              >
                {code.map((digit, i) => (
                  <input
                    key={i}
                    id={`code-${i}`}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleCodeChange(i, e.target.value)}
                    onKeyDown={(e) => handleCodeKeyDown(i, e)}
                    className={`w-11 h-14 text-center text-xl font-bold rounded-xl border-2 outline-none transition-all ${
                      digit
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                        : "border-gray-200 bg-gray-50 text-gray-800"
                    } focus:border-indigo-500 focus:bg-indigo-50`}
                  />
                ))}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold hover:bg-indigo-700 transition disabled:opacity-60"
              >
                {loading ? "Vérification..." : "Vérifier le code"}
              </button>

              {/* Renvoyer */}
              <p className="text-center text-xs text-gray-400">
                Vous n'avez pas reçu le code ?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setStep("email");
                    setCode(["", "", "", "", "", ""]);
                    setError("");
                  }}
                  className="text-indigo-500 hover:underline font-medium"
                >
                  Renvoyer
                </button>
              </p>
            </form>
          ) : (
            /* ÉTAPE 3 : Nouveau mot de passe */
            <form onSubmit={handleResetPassword} className="space-y-4 mt-2">
              <p className="text-gray-500 text-sm">
                Choisissez un nouveau mot de passe sécurisé.
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">
                  Nouveau mot de passe
                </label>
                <div className="flex items-center bg-gray-100 rounded-xl px-4">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-transparent py-3 outline-none text-gray-800"
                    placeholder="Min. 12 car. majuscule, chiffre, symbole"
                  />
                  <EyeIcon
                    show={showPassword}
                    toggle={() => setShowPassword(!showPassword)}
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">
                  Confirmer mot de passe
                </label>
                <div className="flex items-center bg-gray-100 rounded-xl px-4">
                  <input
                    type={showConfirm ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full bg-transparent py-3 outline-none text-gray-800"
                    placeholder="Confirmez votre mot de passe"
                  />
                  <EyeIcon
                    show={showConfirm}
                    toggle={() => setShowConfirm(!showConfirm)}
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold hover:bg-indigo-700 transition disabled:opacity-60"
              >
                {loading ? "Modification..." : "Modifier le mot de passe"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
