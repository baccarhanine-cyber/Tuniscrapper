function mapAppelOffre(item) {
  return {
    référence: item.bidNo || item.bidId,
    description: item.bidNmFr || item.bidNmAr || item.bidNmEn || "N/A",
    titre: item.bidNmFr || item.bidNmAr || item.bidNmEn || "N/A",
    dateDePublication: item.publicDt ? new Date(item.publicDt) : null,
    dateDébutDesSoumissions: item.bdRecvStaDt
      ? new Date(item.bdRecvStaDt)
      : null,
    dateExpération: item.bdRecvEndDt ? new Date(item.bdRecvEndDt) : null,
    dateOverturePlis: item.openDt ? new Date(item.openDt) : null,
    promoteur: item.bidInstNm || item.instNm || "N/A",
    Avis: "Appel d'offre",
    source: "tuneps",
    type: "National",
    nature: "Public",
    retraitDecahierDecharges: "Tuneps",
    pays: "tunisie",

    // Champs additionnels si disponibles
    secteur: item.bidTypNm || null,
    region: item.regionNm || null,
    devise: item.currencyCd || null,
  };
}

function mapConsultation(item) {
  return {
    référence: item.shopNo || item.shopId,
    description: item.shopNmFr || item.shopNmAr || item.shopNmEn || "N/A",
    titre: item.shopNmFr || item.shopNmAr || item.shopNmEn || "N/A",
    dateDePublication: item.publicDt ? new Date(item.publicDt) : null,
    dateDébutDesSoumissions: item.spRecvStaDt
      ? new Date(item.spRecvStaDt)
      : null,
    dateExpération: item.spRecvEndDt ? new Date(item.spRecvEndDt) : null,
    dateOverturePlis: item.openDt ? new Date(item.openDt) : null,
    promoteur: item.instNm || "N/A",
    Avis: "avis consultation",
    NumeroConsultation: item.shopNo || item.shopId,
    source: "tuneps",
    type: "National",
    nature: "Public",
    retraitDecahierDecharges: "Tuneps",
    pays: "tunisie",

    // Champs additionnels si disponibles
    secteur: item.shopTypNm || null,
    region: item.regionNm || null,
    devise: item.currencyCd || null,
  };
}

function validateMappedData(data) {
  if (!data.référence) {
    console.warn("Données invalides: référence manquante");
    return false;
  }
  if (!data.description || data.description === "N/A") {
    console.warn(
      `Données invalides pour ${data.référence}: description manquante`,
    );
    return false;
  }
  return true;
}

module.exports = {
  mapAppelOffre,
  mapConsultation,
  validateMappedData,
};
