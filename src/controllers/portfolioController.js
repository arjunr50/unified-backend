const Personal = require("../models/personal");
const Project = require("../models/project");
const Technology = require("../models/technology");

// Fields returned to clients, so the response shape stays fixed even if
// documents carry extra fields (and `__v` is never sent).
const PERSONAL_FIELDS = "name title about description no_of_projects phone email location exp contact linkedin github";
const PROJECT_FIELDS = "title description image url tech_stack category";
const TECHNOLOGY_FIELDS = "name icon category";

// Portfolio content changes rarely, so the combined response is kept in memory
// for a short time instead of hitting MongoDB three times per request.
const CACHE_TTL_MS = 5 * 60 * 1000;
let cachedPortfolio = null;
let cachedAt = 0;

// `_id` embeds the insert time, so sorting by it descending gives the newest document.
const findPersonal = () => Personal.findOne().sort({ _id: -1 }).select(PERSONAL_FIELDS).lean();
const findProjects = (order = 1) => Project.find().sort({ project_id: order }).select(PROJECT_FIELDS).lean();
const findTechnology = () => Technology.find().sort({ tech_id: 1 }).select(TECHNOLOGY_FIELDS).lean();

const sendServerError = (res, description, error) =>
  res.status(500).json({
    success: false,
    description,
    error: process.env.NODE_ENV === "development" ? error.message : undefined,
  });

exports.getPortfolioData = async (req, res) => {
  try {
    const isFresh = cachedPortfolio && Date.now() - cachedAt < CACHE_TTL_MS;

    if (!isFresh) {
      // Promise.all (not allSettled): if any query fails the whole request fails,
      // rather than returning partial data that the website would then publish.
      const [personal, projects, technology] = await Promise.all([findPersonal(), findProjects(), findTechnology()]);

      if (!personal && projects.length === 0 && technology.length === 0) {
        return res.status(404).json({
          success: false,
          description: "No portfolio data found in database",
        });
      }

      cachedPortfolio = { personal, projects, technology };
      cachedAt = Date.now();
    }

    res.set("Cache-Control", "public, max-age=300");
    res.status(200).json({
      success: true,
      description: "Portfolio data retrieved successfully",
      timestamp: new Date().toISOString(),
      data: cachedPortfolio,
    });
  } catch (error) {
    sendServerError(res, "Failed to fetch portfolio data", error);
  }
};

exports.getPersonal = async (req, res) => {
  try {
    const personal = await findPersonal();
    if (!personal) {
      return res.status(404).json({ success: false, description: "No personal data found" });
    }
    res.json({ success: true, description: "Personal data retrieved successfully", data: personal });
  } catch (error) {
    sendServerError(res, "Failed to fetch personal data", error);
  }
};

exports.getProjects = async (req, res) => {
  try {
    const projects = await findProjects(-1);
    res.json({
      success: true,
      description: `Retrieved ${projects.length} project(s)`,
      count: projects.length,
      data: projects,
    });
  } catch (error) {
    sendServerError(res, "Failed to fetch projects", error);
  }
};

exports.getTechnology = async (req, res) => {
  try {
    const technology = await findTechnology();
    res.json({
      success: true,
      description: `Retrieved ${technology.length} technology item(s)`,
      count: technology.length,
      data: technology,
    });
  } catch (error) {
    sendServerError(res, "Failed to fetch technology", error);
  }
};
