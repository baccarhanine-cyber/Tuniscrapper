const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    employeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: ["extraction", "appel_offre", "classification", "tache"],
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    lu: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

notificationSchema.index({ employeId: 1, createdAt: -1 });

module.exports = mongoose.model("Notification", notificationSchema);
