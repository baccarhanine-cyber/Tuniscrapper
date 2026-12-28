const axios = require("axios");

const API_APPELS = "https://www.tuneps.tn/api2/portail/bid/master/data";
const API_CONSULT = "https://www.tuneps.tn/api2/portail/vSpShopMaster/data";

async function fetchAppelsOffres() {
  const res = await axios.get(API_APPELS);
  return res.data.payload.data;
}

async function fetchConsultations() {
  const res = await axios.get(API_CONSULT);
  return res.data.payload.data;
}

module.exports = { fetchAppelsOffres, fetchConsultations };
