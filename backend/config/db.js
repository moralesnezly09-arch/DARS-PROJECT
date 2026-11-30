const mongoose = require("mongoose");

// This function connects our backend to the MongoDB database.
// We call it once, when the server starts (see server.js).
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected successfully.");
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1); // stop the server if we can't connect to the database
  }
};

module.exports = connectDB;