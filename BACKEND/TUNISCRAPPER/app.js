const express = require("express");
const http = require("http"); //  nécessaire pour Socket.io
const { Server } = require("socket.io");
const cookieParser = require("cookie-parser");
const logger = require("morgan");
const cors = require("cors");
const { startCleanupCron } = require("./services/CleanupService");

require("dotenv").config();
const { connectToMongoDb } = require("./config/db");

const NotificationService = require("./services/NotificationService");

const tunepsRouter = require("./routes/tunepsRouter");
const ExtractionRouter = require("./routes/ExtractionRouter");
const SourceWebRouter = require("./routes/SourceWebRouter");
const AppelOffreRouter = require("./routes/AppelOffreRouter");
const UserRouter = require("./routes/UserRouter");
const TachesRouter = require("./routes/TachesRouter");
const ClassificationRouter = require("./routes/ClassificationRouter");
const SecteurRouter = require("./routes/SecteurRouter");
const NotificationRouter = require("./routes/NotificationRouter");
const CleanupRouter = require("./routes/CleanupRouter");
const KPI = require("./routes/KPI");

const app = express();
const server = http.createServer(app); //  server HTTP séparé

// Middlewares
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  }),
);

app.use(logger("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

app.use("/uploads", express.static("uploads"));
//  Routes
app.get("/", (req, res) => {
  res.json({
    message: "Bienvenue sur l'API de TUNISCRAPPER",
    version: "1.0.0",
  });
});

app.use("/api/tuneps", tunepsRouter);
app.use("/extractions", ExtractionRouter);
app.use("/sourcesweb", SourceWebRouter);
app.use("/appelsoffres", AppelOffreRouter);
app.use("/auth", UserRouter);
app.use("/tasks", TachesRouter);
app.use("/classification", ClassificationRouter);
app.use("/secteurs", SecteurRouter);
app.use("/api/notifications", NotificationRouter);
app.use("/api/admin", CleanupRouter); // route pour le nettoyage manuel (test)
app.use("/api/kpi", KPI);

//  Socket.io
//on crre l'istance socker.io
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true, //cookie session ne seraient pas envoyé avec la connexion socket
  },
});

NotificationService.init(io); //  initialiser le service

//navigateur connecte socker io est declenché automatiquement
io.on("connection", (socket) => {
  console.log(`[Socket.io] Client connecté : ${socket.id}`);

  //mecanisme de room quant emplyé se connecte tsir creation salle virtuelle baeed ki nheb nabath notif namel io.to...emit() et seul son navigateur le recoit
  socket.on("join", (employeId) => {
    socket.join(`employe_${employeId}`);
    console.log(`[Socket.io] Employé ${employeId} a rejoint sa room`);
  });

  //socket detecti automatiquement les deconnexions
  socket.on("disconnect", () => {
    console.log(`[Socket.io] Client déconnecté : ${socket.id}`);
  });
});

// Gestion des erreurs
app.use((req, res) => {
  res.status(404).json({ message: "Route non trouvée" });
});

app.use((err, req, res, next) => {
  res.status(err.status || 500).json({
    message: err.message,
    error: req.app.get("env") === "development" ? err : {},
  });
});

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

//  Démarrage
const PORT = process.env.PORT || 5000;
connectToMongoDb();
startCleanupCron();
server.listen(PORT, () => console.log("Server running on port", PORT));

module.exports = app;
