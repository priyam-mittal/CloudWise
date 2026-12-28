
# CloudWise – Cloud Cost & Scalability Estimator

## About the Project
CloudWise is a cloud cost comparison and scalability estimation platform. It helps users compare different cloud service models, estimate monthly costs, simulate elasticity, and evaluate capacity for an 800-user workload.

## Features
- Cloud cost comparison
- IaaS and Reserved IaaS estimation
- PaaS and SaaS cost estimation
- On-premise cost estimation
- Elasticity simulation
- 800-user scalability estimation
- Cloud recommendation
- Save and load scenarios
- Compare saved scenarios
- Share scenarios using links

## Technology Stack

### Frontend
- React
- Vite
- JavaScript
- CSS

### Backend
- Node.js
- Express.js
- REST API

### Database
- Neon PostgreSQL

## Project Structure

cloud-project/
├── backend/
│   ├── server.js
│   ├── estimator.js
│   └── .env
├── frontend/
│   └── src/
│       └── App.jsx
└── README.md

## Installation

### 1. Clone the Repository
git clone YOUR_GITHUB_REPOSITORY_URL

### 2. Backend Setup
cd backend
npm install

Create a `.env` file and configure:

PORT=5000
DATABASE_URL=YOUR_NEON_DATABASE_URL

Start backend:
npm run dev

### 3. Frontend Setup
Open another terminal:

cd frontend
npm install
npm run dev

Open the local URL displayed by Vite.

## API Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | / | Backend status |
| GET | /health | Health check |
| POST | /api/estimate | Calculate cloud costs |
| POST | /api/scenarios | Save scenario |
| GET | /api/scenarios/:id | Load scenario |
| POST | /api/scenarios/compare | Compare scenarios |

## Scalability Simulation
CloudWise includes a capacity estimation for 800 users.

The simulation estimates:
- Required instances
- Available capacity
- Overload requests
- Target utilisation

Note: This is a capacity estimate, not a real load test.

## Database
CloudWise uses Neon PostgreSQL to store saved scenarios and their results.

## Project Objective
To help users understand cloud cost differences, elasticity, scalability, and suitable cloud deployment choices.
