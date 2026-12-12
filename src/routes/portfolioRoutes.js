const express = require("express");
const router = express.Router();
const portfolioController = require("../controllers/portfolioController");

// Single API endpoint for all portfolio data
router.get("/", portfolioController.getPortfolioData);

module.exports = router;
