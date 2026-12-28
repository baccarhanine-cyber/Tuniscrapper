const SourceWebModel = require("../models/SourceWebModel");

//TUNEPS
module.exports.ajouterSourceWeb = async (req, res) => {
  const source = await SourceWebModel.create({
    nomSite: req.body.nomSite,
    UrlBase: req.body.UrlBase,
    isActive: true,
    typeSource: "SITE WEB",
  });
  res.json({ source });
};
