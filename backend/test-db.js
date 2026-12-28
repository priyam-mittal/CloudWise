
require("dotenv").config();
const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

async function testConnection() {
  try {
    const result = await pool.query(
      "SELECT NOW() AS current_time"
    );

    console.log("Neon Database Connected Successfully!");
    console.log("Database Time:", result.rows[0].current_time);
  } catch (error) {
    console.error("Database Connection Failed:", error.message);
  } finally {
    await pool.end();
  }
}

testConnection();
