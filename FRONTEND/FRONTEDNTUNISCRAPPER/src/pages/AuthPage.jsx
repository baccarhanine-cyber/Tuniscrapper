import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  register,
  login as loginApi,
  resendActivation,
} from "../Services/ApiUser";
import { useAuth } from "../AuthContext";

import ForgotPasswordModal from "./Forgetpassword";

function EyeIcon({ show, toggle }) {
  return (
    <button
      type="button"
      onClick={toggle}
      className="text-gray-400 hover:text-gray-600 ml-2 flex-shrink-0"
    >
      {show ? (
        // Mot de passe VISIBLE  afficher œil normal (pour cacher)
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
        // Mot de passe CACHÉ  afficher œil barré (pour montrer)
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

function EmailSentPanel({ email, onBack }) {
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMsg, setResendMsg] = useState("");

  const handleResend = async () => {
    setResendLoading(true);
    try {
      await resendActivation(email);
      setResendMsg("Email renvoyé avec succès !");
    } catch {
      setResendMsg("Erreur lors du renvoi.");
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <div className="w-full flex flex-col items-center justify-center gap-6 py-10 px-8 text-center">
      <div className="relative">
        <div className="w-24 h-24 rounded-full bg-indigo-50 flex items-center justify-center">
          <svg
            className="w-12 h-12 text-indigo-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25H4.5a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5H4.5a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
            />
          </svg>
        </div>
        <div className="absolute -bottom-1 -right-1 w-7 h-7 bg-green-500 rounded-full flex items-center justify-center shadow-md">
          <svg
            className="w-4 h-4 text-white"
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
        </div>
      </div>
      <div>
        <h3 className="text-2xl font-bold text-gray-800 mb-2">
          Vérifiez votre boîte mail
        </h3>
        <p className="text-gray-500 text-sm leading-relaxed max-w-xs mx-auto">
          Un email d'activation a été envoyé à{" "}
          <span className="font-semibold text-indigo-600 break-all">
            {email}
          </span>
          .
          <br />
          Veuillez cliquer sur le lien pour activer votre compte.
        </p>
      </div>
      <div className="w-full max-w-xs bg-gray-50 rounded-2xl p-4 text-left space-y-3">
        {[
          { step: "1", text: "Ouvrez votre application de messagerie" },
          { step: "2", text: "Recherchez un email de notre part" },
          { step: "3", text: "Cliquez sur le lien d'activation" },
        ].map(({ step, text }) => (
          <div key={step} className="flex items-center gap-3">
            <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 text-xs font-bold flex items-center justify-center flex-shrink-0">
              {step}
            </div>
            <span className="text-sm text-gray-600">{text}</span>
          </div>
        ))}
      </div>
      {resendMsg && (
        <p className="text-xs font-medium text-gray-600">{resendMsg}</p>
      )}
      <p className="text-xs text-gray-400">
        Vous n'avez pas reçu l'email ?{" "}
        <button
          onClick={handleResend}
          disabled={resendLoading}
          className="text-indigo-500 hover:underline font-medium disabled:opacity-50"
        >
          {resendLoading ? "Envoi..." : "Renvoyer"}
        </button>
      </p>
      <button
        onClick={onBack}
        className="text-sm text-gray-400 hover:text-gray-600 flex items-center gap-1 transition"
      >
        <svg
          className="w-4 h-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15.75 19.5L8.25 12l7.5-7.5"
          />
        </svg>
        Retour à la connexion
      </button>
    </div>
  );
}

//lel navigation lel page ta3 admin wle chef...
export default function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [showForgot, setShowForgot] = useState(false);

  //  Détecter si on vient d'une activation réussie
  //recuperei parametre url ychoufah activer wle
  const isJustActivated =
    new URLSearchParams(location.search).get("activated") === "true";
  useEffect(() => {
    if (isJustActivated) {
      setMode("login");
    }
  }, [isJustActivated]); //force mode login apres activation email

  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [registerName, setRegisterName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerConfirm, setRegisterConfirm] = useState("");

  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showRegisterConfirm, setShowRegisterConfirm] = useState(false);

  const isLogin = mode === "login";
  const isEmailSent = mode === "email-sent";

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      //connexion back
      const data = await loginApi({
        email: loginEmail,
        password: loginPassword,
      });

      // Utilise login du contexte pour sauvegarder
      login(data.data.user, data.data.token);

      // Redirection selon le rôle
      if (data.data.user.role === "admin") navigate("/admin/dashboard");
      else if (data.data.user.role === "chef de projet")
        navigate("/chef/dashboard");
      else navigate("/employe/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.message || "Email ou mot de passe incorrect.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (registerPassword !== registerConfirm)
      return setError("Les mots de passe ne correspondent pas.");
    setLoading(true);
    try {
      await register({
        name: registerName,
        email: registerEmail,
        password: registerPassword,
        confirmPassword: registerConfirm,
      });
      setEmail(registerEmail);
      setMode("email-sent"); //interface tgolk fama email tb3thlk
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'inscription.");
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = () => {
    setMode("login");
    setError("");
    setEmail("");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-4xl rounded-3xl shadow-xl overflow-hidden flex bg-white">
        {!isEmailSent && (
          <div
            className={`w-1/2 bg-indigo-600 text-white flex flex-col items-center justify-center p-10 transition-all duration-500 ${isLogin ? "rounded-r-[60px]" : "order-2 rounded-l-[60px]"}`}
          >
            {isLogin ? (
              <>
                <h2 className="text-3xl font-bold mb-2">
                  Bonjour, bienvenue !
                </h2>
                <p className="mb-6 opacity-80">Vous n'avez pas de compte ?</p>
                <button
                  onClick={() => {
                    setMode("register");
                    setError("");
                  }}
                  className="border border-white px-8 py-2 rounded-full font-semibold hover:bg-white hover:text-indigo-600 transition"
                >
                  S'inscrire
                </button>
              </>
            ) : (
              <>
                <h2 className="text-3xl font-bold mb-2">
                  Heureux de vous revoir !
                </h2>
                <p className="mb-6 opacity-80">Vous avez déjà un compte ?</p>
                <button
                  onClick={() => {
                    setMode("login");
                    setError("");
                  }}
                  className="border border-white px-8 py-2 rounded-full font-semibold hover:bg-white hover:text-indigo-600 transition"
                >
                  Se connecter
                </button>
              </>
            )}
          </div>
        )}

        <div
          className={`flex flex-col justify-center gap-6 transition-all duration-300 ${isEmailSent ? "w-full p-10" : `w-1/2 p-10 ${isLogin ? "" : "order-1"}`}`}
        >
          {isEmailSent ? (
            <EmailSentPanel email={email} onBack={handleBackToLogin} />
          ) : isLogin ? (
            <>
              <h2 className="text-3xl font-bold text-gray-800 mb-2">
                Connexion
              </h2>

              {/*  Message vert après activation réussie */}
              {isJustActivated && (
                <div className="bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-3 rounded-xl flex items-center gap-2">
                  <svg
                    className="w-5 h-5 flex-shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M4.5 12.75l6 6 9-13.5"
                    />
                  </svg>
                  Compte activé avec succès ! Vous pouvez maintenant vous
                  connecter.
                </div>
              )}

              {/* Message erreur */}
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-xl">
                  {error}
                </div>
              )}

              <form className="space-y-4" onSubmit={handleLoginSubmit}>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">
                    Email
                  </label>
                  <div className="flex items-center bg-gray-100 rounded-xl px-4">
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="w-full bg-transparent py-3 outline-none text-gray-800"
                      placeholder="Saisissez votre email"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">
                    Mot de passe
                  </label>
                  <div className="flex items-center bg-gray-100 rounded-xl px-4">
                    <input
                      type={showLoginPassword ? "text" : "password"}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full bg-transparent py-3 outline-none text-gray-800"
                      placeholder="Saisissez votre mot de passe"
                    />
                    <EyeIcon
                      show={showLoginPassword}
                      toggle={() => setShowLoginPassword(!showLoginPassword)}
                    />
                  </div>
                </div>

                <div className="flex justify-end text-sm">
                  <button
                    type="button"
                    onClick={() => setShowForgot(true)}
                    className="text-indigo-600 hover:underline"
                  >
                    Mot de passe oublié ?
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold hover:bg-indigo-700 transition disabled:opacity-60"
                >
                  {loading ? "Connexion..." : "Se connecter"}
                </button>
              </form>
            </>
          ) : (
            <>
              <h2 className="text-3xl font-bold text-gray-800 mb-2">
                Inscription
              </h2>
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-xl">
                  {error}
                </div>
              )}
              <form className="space-y-4" onSubmit={handleRegisterSubmit}>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">
                    Nom complet
                  </label>
                  <div className="flex items-center bg-gray-100 rounded-xl px-4">
                    <input
                      type="text"
                      required
                      value={registerName}
                      onChange={(e) => setRegisterName(e.target.value)}
                      className="w-full bg-transparent py-3 outline-none text-gray-800"
                      placeholder="Saisissez votre nom"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">
                    Email
                  </label>
                  <div className="flex items-center bg-gray-100 rounded-xl px-4">
                    <input
                      type="email"
                      required
                      value={registerEmail}
                      onChange={(e) => setRegisterEmail(e.target.value)}
                      className="w-full bg-transparent py-3 outline-none text-gray-800"
                      placeholder="Saisissez votre adresse e‑mail"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">
                    Mot de passe
                  </label>
                  <div className="flex items-center bg-gray-100 rounded-xl px-4">
                    <input
                      type={showRegisterPassword ? "text" : "password"}
                      required
                      value={registerPassword}
                      onChange={(e) => setRegisterPassword(e.target.value)}
                      className="w-full bg-transparent py-3 outline-none text-gray-800"
                      placeholder="Min. 12 car. majuscule, chiffre, symbole"
                    />
                    <EyeIcon
                      show={showRegisterPassword}
                      toggle={() =>
                        setShowRegisterPassword(!showRegisterPassword)
                      }
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">
                    Confirmer mot de passe
                  </label>
                  <div className="flex items-center bg-gray-100 rounded-xl px-4">
                    <input
                      type={showRegisterConfirm ? "text" : "password"}
                      required
                      value={registerConfirm}
                      onChange={(e) => setRegisterConfirm(e.target.value)}
                      className="w-full bg-transparent py-3 outline-none text-gray-800"
                      placeholder="Confirmez votre mot de passe"
                    />
                    <EyeIcon
                      show={showRegisterConfirm}
                      toggle={() =>
                        setShowRegisterConfirm(!showRegisterConfirm)
                      }
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold hover:bg-indigo-700 transition disabled:opacity-60"
                >
                  {loading ? "Création en cours..." : "S'inscrire"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
      {showForgot && (
        <ForgotPasswordModal onClose={() => setShowForgot(false)} />
      )}
    </div>
  );
}
