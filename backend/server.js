
const express = require("express");
const cors = require("cors");
require("dotenv").config();
const { Pool } = require("pg");

const {
  calculateCosts,
  simulateElasticity,
  simulateScalability,
  recommendCloud
} = require("./estimator");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// Neon Database Connection
const databaseUrl = process.env.DATABASE;

if (!databaseUrl) {
  console.error("DATABASE environment variable is missing!");
}

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: {
    rejectUnauthorized: false
  },
  connectionTimeoutMillis: 10000
});

// Database connection error logging
pool.on("error", (error) => {
  console.error("Unexpected Database Error:", error.message);
});

// Home Route
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to CloudWise API"
  });
});

// Health Check
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "CloudWise Backend is Running",
    roll_no: "2026B01030003",
    problem: 2,
    timestamp: new Date()
  });
});

// Neon Database Connection Test
app.get("/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");

    res.status(200).json({
      success: true,
      message: "Neon Database Connected Successfully",
      time: result.rows[0].now
    });

  } catch (error) {
    console.error("Database Test Error:", error.message);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Cost Estimation + Scalability
app.post("/api/estimate", async (req, res) => {
  try {
    const {
      users,
      trafficCurve,
      storageGB,
      dataOutGB
    } = req.body;

    if (
      !Number.isFinite(Number(users)) ||
      !Array.isArray(trafficCurve) ||
      trafficCurve.length !== 24 ||
      !Number.isFinite(Number(storageGB)) ||
      !Number.isFinite(Number(dataOutGB)) ||
      trafficCurve.some(value =>
        !Number.isFinite(Number(value)) || Number(value) < 0
      ) ||
      Number(users) < 0 ||
      Number(storageGB) < 0 ||
      Number(dataOutGB) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid input data. Provide 24 hourly traffic values and valid non-negative numbers."
      });
    }

    const workload = {
      ...req.body,
      users: Number(users),
      trafficCurve: trafficCurve.map(Number),
      storageGB: Number(storageGB),
      dataOutGB: Number(dataOutGB)
    };

    const costs = calculateCosts(workload);
    const elasticity = simulateElasticity(workload.trafficCurve);
    const scalability = simulateScalability(workload);
    const recommendation = recommendCloud(workload);

    res.json({
      success: true,
      monthlyCosts: costs,
      elasticity,
      scalability,
      recommendation
    });

  } catch (error) {
    console.error("Estimate Error:", error);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Save Scenario
app.post("/api/scenarios", async (req, res) => {
  try {
    const { name, workload, result } = req.body;

    if (!name || !workload || !result) {
      return res.status(400).json({
        success: false,
        message: "Name, workload and result are required"
      });
    }

    const query = `
      INSERT INTO scenarios (name, workload, result)
      VALUES ($1, $2, $3)
      RETURNING id, name, created_at
    `;

    const savedScenario = await pool.query(query, [
      name,
      JSON.stringify(workload),
      JSON.stringify(result)
    ]);

    res.status(201).json({
      success: true,
      message: "Scenario saved successfully",
      scenario: savedScenario.rows[0]
    });

  } catch (error) {
    console.error("Save Scenario Error:", error);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Load Scenario
app.get("/api/scenarios/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id) || Number(id) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid scenario ID"
      });
    }

    const result = await pool.query(
      "SELECT * FROM scenarios WHERE id = $1",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Scenario not found"
      });
    }

    res.json({
      success: true,
      scenario: result.rows[0]
    });

  } catch (error) {
    console.error("Load Scenario Error:", error);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Compare Two Scenarios
app.post("/api/scenarios/compare", async (req, res) => {
  try {
    const id1 = Number(
      req.body.id1 ?? req.body.scenarioIds?.[0]
    );

    const id2 = Number(
      req.body.id2 ?? req.body.scenarioIds?.[1]
    );

    if (
      !Number.isSafeInteger(id1) ||
      !Number.isSafeInteger(id2) ||
      id1 <= 0 ||
      id2 <= 0 ||
      id1 === id2
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide two different valid scenario IDs"
      });
    }

    const result = await pool.query(
      `SELECT id, name, workload, result, created_at
       FROM scenarios
       WHERE id = ANY($1::int[])
       ORDER BY id`,
      [[id1, id2]]
    );

    if (result.rows.length !== 2) {
      return res.status(404).json({
        success: false,
        message: "One or both scenarios were not found"
      });
    }

    res.json({
      success: true,
      scenarios: result.rows
    });

  } catch (error) {
    console.error("Compare Scenario Error:", error);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`CloudWise backend running on port ${PORT}`);
});
