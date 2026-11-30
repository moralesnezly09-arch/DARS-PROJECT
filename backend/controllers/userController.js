const User = require("../models/User");

async function getProfile(req, res) {
  try {
    const user = await User.findById(req.user.id).select("-password -resetCode -resetCodeExpires");
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }
    return res.json(user);
  } catch (error) {
    console.error("Profile lookup failed:", error.message);
    return res.status(500).json({ message: "Unable to load profile." });
  }
}

async function updateProfile(req, res) {
  try {
    const updates = {};
    for (const field of ["name", "year", "program"]) {
      if (typeof req.body[field] === "string") {
        updates[field] = req.body[field].trim();
      }
    }
    if (req.file) {
      updates.profilePicture = `/uploads/avatars/${req.file.filename}`;
    }

    const user = await User.findByIdAndUpdate(req.user.id, updates, {
      new: true,
      runValidators: true,
    }).select("-password -resetCode -resetCodeExpires");

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }
    return res.json({ user });
  } catch (error) {
    console.error("Profile update failed:", error.message);
    return res.status(500).json({ message: "Unable to update profile." });
  }
}

async function getSearchHistory(req, res) {
  try {
    const user = await User.findById(req.user.id).select("searchHistory");
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }
    return res.json(user.searchHistory);
  } catch (error) {
    console.error("Search history lookup failed:", error.message);
    return res.status(500).json({ message: "Unable to load search history." });
  }
}

async function clearSearchHistory(req, res) {
  try {
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { searchHistory: [] } },
      { new: true }
    );
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }
    return res.json({ message: "Search history cleared." });
  } catch (error) {
    console.error("Search history clear failed:", error.message);
    return res.status(500).json({ message: "Unable to clear search history." });
  }
}

module.exports = { getProfile, updateProfile, getSearchHistory, clearSearchHistory };
