// Hook React générique pour polling temps réel
// Usage : const { data, loading, error } = useKpi(fetchFn, 30000)
import { useState, useEffect, useCallback, useRef } from "react";

//creation du non evenement personnalisé pour le rafraichissement manuel des KPI
const KPI_REFRESH_EVENT = "kpi:refresh";

//hook principale
export function useKpi(fetchFn, interval = 30000, initialData = null) {
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState(null);
  //stocke id du setinterval
  const timerRef = useRef(null);
  //permet de savoir si cmposant encore monté ( affiché/existant)evite erreur react
  const mountedRef = useRef(true);

  //donction principale recuperation KPI
  const fetch = useCallback(async () => {
    try {
      const res = await fetchFn();
      if (mountedRef.current) {
        setData(res.data);
        setError(null);
      }
    } catch (err) {
      if (mountedRef.current) setError(err.message);
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [fetchFn]);

  useEffect(() => {
    mountedRef.current = true;
    fetch();
    timerRef.current = setInterval(fetch, interval);

    const handleRefresh = () => {
      fetch();
    };

    //fonstion refresh manuel globale
    //ki utilisateur revient sur onglet on recharge automatiquement kpi
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        fetch();
      }
    };

    //event personnalise pour le rafraichissement manuel des KPI
    window.addEventListener(KPI_REFRESH_EVENT, handleRefresh);
    //ki utilisateur yarga3 lel fenetre
    window.addEventListener("focus", handleRefresh);
    //onglet redevient visible
    document.addEventListener("visibilitychange", handleVisibilityChange);

    //cleanup fonction pour nettoyer les timers et les event listeners lors du démontage du composant
    //execute wa9teli composant détruit ou rechargé
    return () => {
      //stop composant
      mountedRef.current = false;
      //evite fuite memoire
      clearInterval(timerRef.current);
      //supprssion listner nettoyage complet
      window.removeEventListener(KPI_REFRESH_EVENT, handleRefresh);
      window.removeEventListener("focus", handleRefresh);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [fetch, interval]);

  //return mta3 hook dou composant yrecuperi data
  return { data, loading, error, refresh: fetch };
}

//permet charger plusieusr kpi dun coup
export function useKpiMulti(configs, interval = 30000) {
  const results = {};

  configs.forEach(({ key, fn }) => {
    results[key] = useKpi(fn, interval);
  });
  return results;
}

//trigger manuel lel mise ajourrrrrrr
export function triggerKpiRefresh() {
  window.dispatchEvent(new CustomEvent(KPI_REFRESH_EVENT));
}
