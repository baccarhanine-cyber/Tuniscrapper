const axios = require("axios");

// URLs des APIs TUNEPS
const API_APPEL_OFFRE = "https://www.tuneps.tn/api2/portail/bid/master/data";
const API_CONSULTATION =
  "https://www.tuneps.tn/api2/portail/vSpShopMaster/data";

async function fetchAppelsOffres(limit = 100, offset = 0) {
  try {
    const requestBody = {
      listSort: [],
      dataSearch: [
        {
          key: "publicYn",
          value: "Y",
          specificSearch: "=",
        },
      ],
      listCol: [],
      pagination: {
        offset: offset, //pour pagination
        limit: limit,
      },
      sort: {
        nameCol: "publicDt",
        direction: "desc nulls last",
      },
    };

    const response = await axios.post(API_APPEL_OFFRE, requestBody, {
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0",
      },
      timeout: 30000, // 30 secondes
    });

    console.log(" Réponse API reçue");
    console.log("Structure:", Object.keys(response.data));

    // La structure est: response.data.data OU response.data.payload.data
    let data = [];

    // ya3teni données be 2 cas different data.data ou data.payload.data khater api externe w tnjm tetbdal
    if (response.data?.data && Array.isArray(response.data.data)) {
      data = response.data.data;
    } else if (
      response.data?.payload?.data &&
      Array.isArray(response.data.payload.data)
    ) {
      data = response.data.payload.data;
    } else {
      console.warn(
        "Structure de réponse inconnue:",
        JSON.stringify(response.data).substring(0, 200),
      );
    }

    console.log(` ${data.length} appels d'offres récupérés`);

    return data;
  } catch (error) {
    console.error("Erreur récupération appels d'offres:", error.message);
    throw new Error(`Erreur API TUNEPS Appels: ${error.message}`);
  }
}

async function fetchConsultations(limit = 100, offset = 0) {
  try {
    const requestBody = {
      listSort: [],
      dataSearch: [
        {
          key: "publicYn",
          value: "Y",
          specificSearch: "=",
        },
      ],
      listCol: [],
      pagination: {
        offset: offset,
        limit: limit,
      },
      sort: {
        nameCol: "publicDt",
        direction: "desc nulls last",
      },
    };

    const response = await axios.post(API_CONSULTATION, requestBody, {
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0",
      },
      timeout: 30000,
    });

    console.log(" Réponse API reçue");
    console.log("Structure:", Object.keys(response.data));

    // La structure est: response.data.data OU response.data.payload.data
    let data = [];

    if (response.data?.data && Array.isArray(response.data.data)) {
      data = response.data.data;
    } else if (
      response.data?.payload?.data &&
      Array.isArray(response.data.payload.data)
    ) {
      data = response.data.payload.data;
    } else {
      console.warn(
        "Structure de réponse inconnue:",
        JSON.stringify(response.data).substring(0, 200),
      );
    }

    console.log(` ${data.length} consultations récupérées`);

    return data;
  } catch (error) {
    console.error(" Erreur récupération consultations:", error.message);
    throw new Error(`Erreur API TUNEPS Consultations: ${error.message}`);
  }
}

async function fetchDetails(id, type = "consultation") {
  try {
    const url =
      type === "appel"
        ? `https://www.tuneps.tn/api2/portail/bid/master/${id}`
        : `https://www.tuneps.tn/api2/portail/vSpShopMaster/${id}`;

    const response = await axios.get(url, {
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0",
      },
      timeout: 30000,
    });

    return response.data;
  } catch (error) {
    console.error(` Erreur récupération détails ${id}:`, error.message);
    throw new Error(`Erreur détails: ${error.message}`);
  }
}

module.exports = {
  fetchAppelsOffres,
  fetchConsultations,
  fetchDetails,
};
