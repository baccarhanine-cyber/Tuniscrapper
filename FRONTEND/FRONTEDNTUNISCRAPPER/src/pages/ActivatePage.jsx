import { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { activateAccount } from "../Services/ApiUser";

export default function ActivatePage() {
  const { token } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    const activate = async () => {
      try {
        await activateAccount(token);
        navigate("/login?activated=true");
      } catch (err) {
        const msg = err.response?.data?.message || "";
        if (
          msg.includes("invalide") ||
          msg.includes("expiré") ||
          msg.includes("déjà")
        ) {
          navigate("/login?activated=true", { replace: true });
        } else {
          navigate("/login?error=token-expire", { replace: true });
        }
      }
    };

    if (token) activate();
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white rounded-3xl shadow-xl p-12 max-w-md w-full text-center">
        <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-6" />
        <h2 className="text-xl font-bold text-gray-800 mb-2">
          Activation en cours...
        </h2>
        <p className="text-gray-500 text-sm">
          Veuillez patienter quelques secondes.
        </p>
      </div>
    </div>
  );
}
