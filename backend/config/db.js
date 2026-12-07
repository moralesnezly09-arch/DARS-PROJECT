const mongoose = require("mongoose");

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 3000;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const connectDB = async () => {
  const uri = (process.env.MONGO_URI || "").trim();
  if (!uri) {
    console.error("MongoDB connection failed: MONGO_URI is missing in backend/.env.");
    process.exit(1);
  }

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000,
        family: 4,
      });
      console.log("MongoDB connected successfully.");
      return;
    } catch (error) {
      console.error(
        `MongoDB connection attempt ${attempt}/${MAX_RETRIES} failed:`,
        error.message
      );
      if (attempt < MAX_RETRIES) {
        console.log(`Retrying MongoDB connection in ${RETRY_DELAY_MS / 1000}s...`);
        await wait(RETRY_DELAY_MS);
      } else {
        if (/whitelist|IP|Could not connect to any servers/i.test(error.message)) {
          console.error(
            "Tip: Check your internet connection and verify your current IP (or 0.0.0.0/0 for dynamic Wi-Fi/hotspot) is allowed under MongoDB Atlas → Network Access."
          );
        }
        process.exit(1);
      }
    }
  }
};

module.exports = connectDB;
