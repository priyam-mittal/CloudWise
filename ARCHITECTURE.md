
# CloudWise – System Architecture

## 1. Overview
CloudWise follows a three-tier architecture consisting of a frontend, backend, and database.

## 2. Architecture Components

### A. Frontend
- Technology: React and Vite
- Provides the user interface.
- Accepts workload inputs.
- Displays cloud cost comparisons.
- Displays elasticity and scalability results.
- Allows users to save, load, and compare scenarios.

### B. Backend
- Technology: Node.js and Express.js
- Runs on port 5000 during local development.
- Provides REST API endpoints.
- Calculates cloud costs.
- Simulates elasticity and scalability.
- Generates cloud recommendations.
- Communicates with the database.

### C. Database
- Technology: Neon PostgreSQL
- Stores saved scenarios.
- Stores workload and estimation results.
- Supports loading and comparing scenarios.

## 3. Request Flow

1. User enters workload details in the frontend.
2. Frontend sends an HTTP request to the backend.
3. Backend processes the workload using estimator functions.
4. Backend returns calculated results.
5. Frontend displays the results.
6. When a scenario is saved, backend stores it in Neon PostgreSQL.

## 4. Architecture Diagram

User
  |
  v
React + Vite Frontend
  |
  | HTTP / REST API
  v
Node.js + Express Backend
  |
  | Database Connection
  v
Neon PostgreSQL

## 5. Deployment Model

- Frontend: Runs using Vite during local development.
- Backend: Runs using Node.js and Express during local development.
- Database: Hosted on Neon PostgreSQL.

Production hosting details will be added after deployment.

## 6. Security
- Database credentials are stored in environment variables.
- `.env` is excluded from Git using `.gitignore`.
- `.env.example` provides the required variable names without real credentials.
