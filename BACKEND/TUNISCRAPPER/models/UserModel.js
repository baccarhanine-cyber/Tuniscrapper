const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Le nom est obligatoire"],
      trim: true,
    },
    phone: { type: String, trim: true, default: "" },
    Ville: { type: String, trim: true, default: "" },
    avatar: { type: String, trim: true, default: "" },
    role: {
      type: String,
      enum: ["admin", "employé", "chef de projet"],
      default: "employé",
    },
  },
  {
    timestamps: true,
  },
);

const User = mongoose.model("User", userSchema);
module.exports = User;
