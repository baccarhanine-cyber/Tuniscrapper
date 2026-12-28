const express = require("express");
const router = express.Router();

const {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  createBulkTasks,
  getAvailableAppels,
} = require("../Controllers/Tachecontroller");

const { protect } = require("../middelware/Authmiddleware");
// Toutes les routes nécessitent d'être connecté
router.use(protect);

router
  .route("/")
  .get(getAllTasks) // GET  /api/tasks
  .post(createTask); // POST /api/tasks  
// assigner un lot d'appels à un employé
router.post("/bulk", createBulkTasks);

router.get("/available-appels", protect, getAvailableAppels);

router
  .route("/:id")
  .get(getTaskById) // GET    /api/tasks/:id
  .put(updateTask) // PUT    /api/tasks/:id
  .delete(deleteTask); // DELETE /api/tasks/:id  (admin / chef de projet)

module.exports = router;
