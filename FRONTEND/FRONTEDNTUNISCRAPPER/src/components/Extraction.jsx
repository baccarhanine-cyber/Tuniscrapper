import {
  lancerExtraction,
  arreterExtraction,
  getHistorique,
} from "../Services/ApiExtraction";
import React, { useState, useRef } from "react";
import { notify } from "../utils/notify";
import { toast } from "sonner";
const TUNEPS_SOURCES = [{ label: "Tuneps", id: "6993389f4c22e32929ecd05d" }];

const Extraction = () => {
  const [sourceWebId, setSourceWebId] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [extractionId, setExtractionId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [dateFilter, setDateFilter] = useState("");

  //  ref pour avoir l'id à jour dans handleStop
  //hadlestop doit toujours avoir dernier id thats why useref meilleur que usestate
  const extractionIdRef = useRef(null);

  const handleCopy = (id) => {
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSelectSource = (id) => setSourceWebId(id);

  const handleStart = () => {
    if (!sourceWebId) return;
    setIsRunning(true); //ui devient verte spinner bouton disabled

    // Garder l'id du toast loading pour le dismisser après
    const toastId = notify.loading("Extraction en cours...");

    lancerExtraction(sourceWebId, { date: dateFilter })
      .then((response) => {
        toast.dismiss(toastId); // dismisser le loading
        notify.success(
          `Extraction terminée ! ${response.data.stats?.nouveaux ?? 0} nouveaux articles.`,
        );
      })
      .catch((error) => {
        const msg = error.response?.data?.message || "";
        toast.dismiss(toastId); // dismisser le loading
        if (!msg.includes("arrêtée")) {
          notify.error(`Erreur: ${msg || "Erreur inconnue"}`);
        }
      })
      //finally important car elle garantit le nettoyage composant
      .finally(() => {
        setIsRunning(false);
        setExtractionId(null);
        extractionIdRef.current = null;
      });

    // L'extraction vient d'être créée en DB on prend la plus récente EN_COURS
    //on attend backedn crre extraction puis frontend recupére historique
    setTimeout(async () => {
      try {
        const res = await getHistorique();
        const derniere = res.data.extractions[0]; // triées par date desc
        if (derniere?.statut === "EN_COURS") {
          extractionIdRef.current = derniere._id;
          setExtractionId(derniere._id);
        }
      } catch {}
    }, 1000);
  };

  const handleStop = async () => {
    const id = extractionIdRef.current;
    if (!id) {
      notify.info("Aucune extraction en cours !");
      return;
    }
    try {
      await arreterExtraction(id);
      setIsRunning(false);
      setExtractionId(null);
      extractionIdRef.current = null;
      notify.info("Extraction arrêtée !");
    } catch (error) {
      console.error(error);
      notify.error("Erreur lors de l'arrêt");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-start justify-center p-8">
      <div className="w-full max-w-2xl space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            Extraction de Données
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Sélectionnez une source et lancez l'extraction.
          </p>
        </div>

        {/* Sources Tuneps */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Sources Tuneps disponibles
            </h2>
          </div>
          <ul className="divide-y divide-gray-100">
            {TUNEPS_SOURCES.map((src) => {
              //couleur bleu etat actif
              const isSelected = sourceWebId === src.id;
              const isCopied = copiedId === src.id;
              return (
                //reaact optimise rerender DOM
                <li
                  key={src.id}
                  className={`flex items-center gap-3 px-4 py-3 transition-colors ${isSelected ? "bg-blue-50" : "hover:bg-gray-50"}`}
                >
                  <button
                    onClick={() => handleSelectSource(src.id)}
                    className={`w-4 h-4 rounded-full border-2 flex-shrink-0 transition-colors ${isSelected ? "border-blue-500 bg-blue-500" : "border-gray-300 bg-white hover:border-blue-400"}`}
                  />
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm font-medium ${isSelected ? "text-blue-700" : "text-gray-800"}`}
                    >
                      {src.label}
                    </p>
                    <p className="text-xs text-gray-400 font-mono truncate">
                      {src.id}
                    </p>
                  </div>
                  <button
                    onClick={() => handleCopy(src.id)}
                    className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-all font-medium ${isCopied ? "bg-green-50 border-green-200 text-green-600" : "bg-white border-gray-200 text-gray-500 hover:border-blue-300 hover:text-blue-600"}`}
                  >
                    {isCopied ? "✓ Copié !" : "Copier ID"}
                  </button>
                  <button
                    onClick={() => handleSelectSource(src.id)}
                    className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-all ${isSelected ? "bg-blue-500 border-blue-500 text-white" : "bg-white border-gray-200 text-gray-500 hover:border-blue-300 hover:text-blue-600"}`}
                  >
                    {isSelected ? "Sélectionné" : "Utiliser"}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Configuration */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-4">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Configuration de l'extraction
          </h2>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">
              ID de la source web
            </label>
            <input
              type="text"
              value={sourceWebId}
              onChange={(e) => setSourceWebId(e.target.value)}
              placeholder="Sélectionnez une source ci-dessus ou saisissez un ID..."
              disabled={isRunning}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm font-mono bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 disabled:opacity-60 transition"
            />
          </div>
        </div>

        {/* Boutons */}
        <div className="flex gap-3">
          <button
            onClick={handleStart}
            //desactive si extraction déja active acune source
            disabled={isRunning || !sourceWebId}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              background: isRunning
                ? "linear-gradient(135deg, #22c55e, #16a34a)"
                : !sourceWebId
                  ? "#e5e7eb"
                  : "linear-gradient(135deg, #2563eb, #1d4ed8)",
              color: !sourceWebId && !isRunning ? "#9ca3af" : "#fff",
              boxShadow: isRunning ? "0 0 0 3px rgba(34,197,94,0.2)" : "none",
            }}
          >
            {isRunning ? (
              <>
                <svg
                  className="animate-spin w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 100 16v-4l-3 3 3 3v-4a8 8 0 01-8-8z"
                  />
                </svg>
                Extraction en cours…
              </>
            ) : (
              <>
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
                    d="M5 3l14 9-14 9V3z"
                  />
                </svg>
                Lancer l'extraction
              </>
            )}
          </button>

          <button
            onClick={handleStop}
            disabled={!isRunning}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              background: isRunning
                ? "linear-gradient(135deg, #ef4444, #dc2626)"
                : "#fee2e2",
              color: isRunning ? "#fff" : "#fca5a5",
            }}
          >
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <rect
                x="6"
                y="6"
                width="12"
                height="12"
                rx="2"
                strokeLinecap="round"
              />
            </svg>
            Arrêter
          </button>
        </div>

        {/* Status bar */}
        {isRunning && (
          <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500" />
            </span>
            <p className="text-sm text-green-700 font-medium">
              Extraction en cours{dateFilter ? ` · ${dateFilter}` : ""}
              {extractionId && (
                <span className="ml-2 font-mono text-xs opacity-60">
                  #{extractionId.slice(-6)}
                </span>
              )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Extraction;
