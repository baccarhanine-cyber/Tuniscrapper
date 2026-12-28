const axios = require("axios");

async function getAppelDetails(id) {
  const res = await axios.get(
    `https://www.tuneps.tn/api2/portail/vSpShopMaster/${id}`,
  );
  return res.data;
}

module.exports = { getAppelDetails };
