require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");

const connectDB = require("./config/db");
const { verifyMailer } = require("./utils/mailer");

const authRoutes = require("./routes/authRoutes");
const paperRoutes = require("./routes/paperRoutes");
const bookmarkRoutes = require("./routes/bookmarkRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const userRoutes = require("./routes/userRoutes");
const contentRoutes = require("./routes/contentRoutes");
const messageRoutes = require("./routes/messageRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const settingsRoutes = require("./routes/settingsRoutes");
const colloquiumRoutes = require("./routes/colloquiumRoutes");
const auditRoutes = require("./routes/auditRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Static files
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/papers", paperRoutes);
app.use("/api/bookmarks", bookmarkRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/users", userRoutes);
app.use("/api/content", contentRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/colloquium", colloquiumRoutes);
app.use("/api/audit-logs", auditRoutes);

// Root & health routes
app.get("/", (req, res) => {
  res.send("DARS CICS API is running.");
});

app.get("/api/health", (req, res) => {
  res.json({ ok: true, service: "dars-backend" });
});

// Server
const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${PORT}`);
      console.log("Backend is accessible on your local network.");
      verifyMailer();
    });
  })
  .catch((error) => {
    console.error("Failed to connect to MongoDB:", error);
    process.exit(1);
  });
