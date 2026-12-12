const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mongoose = require("mongoose");
require("dotenv").config();

// Import database connection
const connectDB = require("./config/database");

// Import routes
const portfolioRoutes = require("./routes/portfolioRoutes");
const verifyApiKey = require("./middleware/api_key_middleware");

// Initialize Express
const app = express();

// Connect to MongoDB
connectDB();

// Middleware
// Standard security headers; also hides "X-Powered-By: Express". Cross-origin resource policy is
// relaxed because this API is meant to be called from other origins (website build, mobile apps).
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin: ["https://arjunr50.github.io"],
    methods: ["GET"],
    allowedHeaders: ["X-API-Key"],
  }),
);

// Single API Route
app.use("/portfolio", verifyApiKey, portfolioRoutes);

// Root endpoint
app.get("/", (req, res) => {
  res.json({
    description: "API is running!",
    timestamp: new Date().toISOString(),
  });
});

// Health check endpoint: reports the real database state (it used to always say "Connected"),
// and returns 503 until MongoDB is connected so deploy checks and warm-up pings can rely on it.
app.get("/health", (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  res.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? "OK" : "DEGRADED",
    timestamp: new Date().toISOString(),
    database: databaseConnected ? "Connected" : "Disconnected",
    uptime: process.uptime(),
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    description: `Route ${req.originalUrl} not found`,
  });
});

// Error handler
app.use((err, req, res, next) => {
  res.status(500).json({
    success: false,
    description: "Internal server error",
    error: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {});

module.exports = app;
