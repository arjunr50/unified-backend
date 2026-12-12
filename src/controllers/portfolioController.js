const Personal = require("../models/personal");
const Project = require("../models/project");
const Technology = require("../models/technology");

const PERSONAL_FIELDS = "name title about description no_of_projects phone email location exp contact linkedin github";
const PROJECT_FIELDS = "title description image url tech_stack category";
const TECHNOLOGY_FIELDS = "name icon category";

exports.getPortfolioData = async (req, res) => {
  try {
    const [personal, projects, technology] = await Promise.all([
      Personal.findOne().sort({ _id: -1 }).select(PERSONAL_FIELDS).lean(),
      Project.find().sort({ project_id: 1 }).select(PROJECT_FIELDS).lean(),
      Technology.find().sort({ tech_id: 1 }).select(TECHNOLOGY_FIELDS).lean(),
    ]);

    if (!personal && projects.length === 0 && technology.length === 0) {
      return res.status(404).json({
        success: false,
        description: "No portfolio data found in database",
      });
    }

    res.status(200).json({
      success: true,
      description: "Portfolio data retrieved successfully",
      timestamp: new Date().toISOString(),
      data: { personal, projects, technology },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      description: "Failed to fetch portfolio data",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};
