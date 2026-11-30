const mongoose = require("mongoose");

// Stores editable page content, keyed by a short name like "help" or "about".
// Admins can edit this text from the Help/About pages themselves.
const contentSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true, // e.g. "help", "about"
    },
    body: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Content", contentSchema);