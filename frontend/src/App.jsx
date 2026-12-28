
import { useState, useEffect } from "react";
import "./App.css";

function App() {
  const [activePage, setActivePage] = useState("home");

  const [users, setUsers] = useState(100);
  const [storageGB, setStorageGB] = useState(100);
  const [dataOutGB, setDataOutGB] = useState(50);
  const [traffic, setTraffic] = useState(Array(24).fill(24));

  const [needsOSControl, setNeedsOSControl] = useState(false);
  const [dataMustStayOnCampus, setDataMustStayOnCampus] = useState(false);
  const [usesReadyMadeSoftware, setUsesReadyMadeSoftware] = useState(false);
  const [requiresPublicAccess, setRequiresPublicAccess] = useState(false);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [savedScenario, setSavedScenario] = useState(null);

  const [scenarioId, setScenarioId] = useState(
    window.location.pathname.startsWith("/scenario/")
      ? window.location.pathname.split("/")[2]
      : null
  );

  // Comparison States
  const [compareId1, setCompareId1] = useState("");
  const [compareId2, setCompareId2] = useState("");
  const [compareData, setCompareData] = useState(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareError, setCompareError] = useState("");

  const services = [
    ["On-demand IaaS", "iaas"],
    ["Reserved IaaS", "reservedIaas"],
    ["PaaS", "paas"],
    ["SaaS", "saas"],
    ["On-Premise", "onPremise"]
  ];

  const formatPrice = (value) =>
    Number(value || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 2
    });

  // Safely get scenario cost
  const getScenarioCost = (scenario, key) => {
    const value = scenario?.result?.monthlyCosts?.[key];

    if (value === undefined || value === null) {
      return null;
    }

    const amount =
      typeof value === "object" ? value.total : value;

    if (amount === undefined || amount === null) {
      return null;
    }

    const number = Number(amount);

    return Number.isFinite(number) ? number : null;
  };

  const handleTrafficChange = (index, value) => {
    const updated = [...traffic];
    updated[index] = value === "" ? "" : Number(value);
    setTraffic(updated);
  };

  const getWorkload = () => ({
    users: Number(users),
    trafficCurve: traffic.map(Number),
    storageGB: Number(storageGB),
    dataOutGB: Number(dataOutGB),
    needsOSControl,
    dataMustStayOnCampus,
    usesReadyMadeSoftware,
    requiresPublicAccess
  });

  // Calculate Estimate
  const calculateEstimate = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");
    setSaveMessage("");
    setSavedScenario(null);
    setScenarioId(null);
    window.history.pushState({}, "", "/");

    if (
      traffic.length !== 24 ||
      traffic.some(
        value => value === "" || !Number.isFinite(value) || value < 0
      ) ||
      Number(users) < 1 ||
      Number(storageGB) < 0 ||
      Number(dataOutGB) < 0
    ) {
      setError("Please enter valid workload values and all 24 traffic values.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(
        "https://cloudwise-backend-1bcs.onrender.com/api/estimate",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(getWorkload())
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Calculation failed");
      }

      setResult(data);

    } catch (err) {
      setError(err.message + ". Check whether backend is running.");
    } finally {
      setLoading(false);
    }
  };

  // Save Scenario
  const saveScenario = async () => {
    if (!result) {
      setSaveMessage("Calculate an estimate before saving.");
      return;
    }

    setSaving(true);
    setSaveMessage("");

    try {
      const response = await fetch(
        "https://cloudwise-backend-1bcs.onrender.com/api/scenarios",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            name: `CloudWise Scenario - ${new Date().toLocaleString()}`,
            workload: getWorkload(),
            result: result
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save scenario");
      }

      const shareLink =
        `${window.location.origin}/scenario/${data.scenario.id}`;

      setScenarioId(data.scenario.id);

      window.history.pushState(
        {},
        "",
        `/scenario/${data.scenario.id}`
      );

      setSavedScenario({
        ...data.scenario,
        shareLink
      });

      setSaveMessage("Scenario saved successfully!");

    } catch (err) {
      setSaveMessage("Save failed: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  // Load Scenario
  const loadScenario = async (id) => {
    try {
      const response = await fetch(
        `https://cloudwise-backend-1bcs.onrender.com/api/scenarios/${id}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Scenario not found");
      }

      const workload = data.scenario.workload;

      setUsers(workload.users);
      setStorageGB(workload.storageGB);
      setDataOutGB(workload.dataOutGB);
      setTraffic(workload.trafficCurve);

      setNeedsOSControl(workload.needsOSControl || false);
      setDataMustStayOnCampus(workload.dataMustStayOnCampus || false);
      setUsesReadyMadeSoftware(workload.usesReadyMadeSoftware || false);
      setRequiresPublicAccess(workload.requiresPublicAccess || false);

      setResult({
        success: true,
        ...data.scenario.result
      });

      setSavedScenario(data.scenario);
      setScenarioId(id);
      setSaveMessage("Saved scenario loaded successfully!");

    } catch (err) {
      setError(err.message);
    }
  };

  // Load shared scenario
  useEffect(() => {
    if (scenarioId) {
      loadScenario(scenarioId);
    }
  }, []);

  // Copy Share Link
  const copyShareLink = async () => {
    if (!savedScenario) return;

    const link =
      savedScenario.shareLink ||
      `${window.location.origin}/scenario/${savedScenario.id}`;

    try {
      await navigator.clipboard.writeText(link);
      setSaveMessage("Shareable link copied!");
    } catch {
      setSaveMessage("Copy failed. Link: " + link);
    }
  };

  // Compare Scenarios
  const compareScenarios = async () => {
    if (
      !compareId1 ||
      !compareId2 ||
      Number(compareId1) < 1 ||
      Number(compareId2) < 1 ||
      Number(compareId1) === Number(compareId2)
    ) {
      setCompareError("Enter two different valid scenario IDs.");
      return;
    }

    setCompareLoading(true);
    setCompareError("");
    setCompareData(null);

    try {
      const response = await fetch(
        "https://cloudwise-backend-1bcs.onrender.com/api/scenarios/compare",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            id1: Number(compareId1),
            id2: Number(compareId2)
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Comparison failed");
      }

      if (!data.scenarios || data.scenarios.length !== 2) {
        throw new Error("Please enter two existing scenario IDs.");
      }

      setCompareData(data.scenarios);

    } catch (err) {
      setCompareError(err.message);
    } finally {
      setCompareLoading(false);
    }
  };

  // Get lowest cost service safely
  const getLowestCost = (scenario) => {
    const availableServices = services
      .map(service => ({
        service,
        cost: getScenarioCost(scenario, service[1])
      }))
      .filter(item => item.cost !== null);

    if (availableServices.length === 0) {
      return null;
    }

    return availableServices.reduce((lowest, current) =>
      current.cost < lowest.cost ? current : lowest
    ).service;
  };

  return (
    <div className="app">

      {/* NAVBAR */}
      <header className="navbar">
        <div className="brand">☁ CloudWise</div>

        <nav className="nav-links">
          <button
            type="button"
            className={activePage === "home" ? "active-nav" : ""}
            onClick={() => setActivePage("home")}
          >
            Home
          </button>

          <button
            type="button"
            className={activePage === "rules" ? "active-nav" : ""}
            onClick={() => setActivePage("rules")}
          >
            How We Decide
          </button>
        </nav>

        <span className="navbar-subtitle">
          Cloud Cost & Service Advisor
        </span>
      </header>

      <main className="container">

        {activePage === "rules" ? (

          <section className="panel rules-page">
            <p className="eyebrow">CLOUDWISE DECISION ENGINE</p>
            <h1>How We Decide</h1>

            <p className="muted">
              CloudWise uses workload requirements to recommend
              suitable cloud service and deployment models.
            </p>

            <h2>1. Service Model Rules</h2>

            <div className="rule-card">
              <h3>IaaS — Infrastructure as a Service</h3>
              <p>Recommended when OS-level control is required.</p>
            </div>

            <div className="rule-card">
              <h3>SaaS — Software as a Service</h3>
              <p>Recommended when ready-made software is sufficient.</p>
            </div>

            <div className="rule-card">
              <h3>PaaS — Platform as a Service</h3>
              <p>Recommended for managed application platforms.</p>
            </div>

            <h2>2. Deployment Model Rules</h2>

            <div className="rule-card">
              <h3>Private Cloud</h3>
              <p>When data must stay on campus without public access.</p>
            </div>

            <div className="rule-card">
              <h3>Hybrid Cloud</h3>
              <p>When campus data restrictions and public access both apply.</p>
            </div>

            <div className="rule-card">
              <h3>Public Cloud</h3>
              <p>When no campus-only data restriction is specified.</p>
            </div>

            <button
              type="button"
              onClick={() => setActivePage("home")}
            >
              Back to Cloud Calculator
            </button>
          </section>

        ) : (

          <>

            {/* HERO */}
            <section className="hero">
              <p className="eyebrow">SMART CLOUD PLANNING</p>
              <h1>Make Better Cloud Decisions</h1>

              <p>
                Compare cloud costs, discover the right service model
                and understand workload elasticity.
              </p>
            </section>

            {scenarioId && (
              <section className="panel">
                <h2>Shared Scenario</h2>
                <p>Scenario ID: {scenarioId}</p>
              </section>
            )}

            {/* WORKLOAD CONFIGURATION */}
            <section className="panel">
              <h2>Workload Configuration</h2>

              <p className="muted">
                Enter your workload details to estimate cloud costs.
              </p>

              <form onSubmit={calculateEstimate}>

                <div className="form-grid">
                  <label>
                    Number of Users
                    <input
                      type="number"
                      min="1"
                      value={users}
                      onChange={e => setUsers(e.target.value)}
                      required
                    />
                  </label>

                  <label>
                    Storage (GB)
                    <input
                      type="number"
                      min="0"
                      value={storageGB}
                      onChange={e => setStorageGB(e.target.value)}
                      required
                    />
                  </label>

                  <label>
                    Data Transfer Out (GB)
                    <input
                      type="number"
                      min="0"
                      value={dataOutGB}
                      onChange={e => setDataOutGB(e.target.value)}
                      required
                    />
                  </label>
                </div>

                <h3>Cloud Requirements</h3>

                <div className="choice-grid">

                  <label className="choice-item">
                    <input
                      type="checkbox"
                      checked={needsOSControl}
                      onChange={e => setNeedsOSControl(e.target.checked)}
                    />
                    <span>OS-level control is required</span>
                  </label>

                  <label className="choice-item">
                    <input
                      type="checkbox"
                      checked={dataMustStayOnCampus}
                      onChange={e => setDataMustStayOnCampus(e.target.checked)}
                    />
                    <span>Data must stay on campus</span>
                  </label>

                  <label className="choice-item">
                    <input
                      type="checkbox"
                      checked={usesReadyMadeSoftware}
                      onChange={e => setUsesReadyMadeSoftware(e.target.checked)}
                    />
                    <span>Ready-made software is sufficient</span>
                  </label>

                  <label className="choice-item">
                    <input
                      type="checkbox"
                      checked={requiresPublicAccess}
                      onChange={e => setRequiresPublicAccess(e.target.checked)}
                    />
                    <span>Public internet access is required</span>
                  </label>

                </div>

                <h3>24-Hour Traffic Curve</h3>

                <p className="muted">
                  Enter requests per second for each hour.
                </p>

                <div className="traffic-grid">
                  {traffic.map((value, index) => (
                    <label key={index} className="traffic-field">
                      <span>Hour {index}</span>

                      <input
                        type="number"
                        min="0"
                        value={value}
                        onChange={e =>
                          handleTrafficChange(index, e.target.value)
                        }
                        required
                      />
                    </label>
                  ))}
                </div>

                <button type="submit" disabled={loading}>
                  {loading ? "Calculating..." : "Calculate Cloud Estimate"}
                </button>

              </form>

              {error && <p className="error">{error}</p>}
            </section>

            {/* CALCULATION RESULTS */}
            {result && (
              <>

                {/* CLOUD RECOMMENDATION */}
                <section className="panel">
                  <h2>Cloud Recommendation</h2>

                  <div className="recommendation-grid">

                    <div className="recommendation-card">
                      <span>Recommended Service Model</span>
                      <h3>{result.recommendation?.serviceModel || "Not Available"}</h3>
                      <p>{result.recommendation?.serviceReason || ""}</p>
                    </div>

                    <div className="recommendation-card">
                      <span>Recommended Deployment Model</span>
                      <h3>{result.recommendation?.deploymentModel || "Not Available"}</h3>
                      <p>{result.recommendation?.deploymentReason || ""}</p>
                    </div>

                  </div>
                </section>

                {/* MONTHLY COSTS */}
                <section className="panel">
                  <h2>Monthly Cost Comparison</h2>

                  <div className="cost-grid">
                    {services.map(([name, key]) => {
                      const cost = getScenarioCost(
                        { result },
                        key
                      );

                      const details = result.monthlyCosts?.[key];

                      return (
                        <div className="cost-card" key={key}>
                          <h3>{name}</h3>

                          <p className="price">
                            {cost === null
                              ? "Not Available"
                              : `₹${formatPrice(cost)}`}
                          </p>

                          <span>Monthly estimate</span>

                          <div className="cost-details">
                            <p>
                              Compute: ₹{formatPrice(details?.compute)}
                            </p>
                            <p>
                              Storage: ₹{formatPrice(details?.storage)}
                            </p>
                            <p>
                              Transfer: ₹{formatPrice(details?.transfer)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* ELASTICITY SIMULATOR */}
                {result.elasticity && (
                  <section className="panel">
                    <h2>Elasticity Simulator</h2>

                    <div className="stats-grid">

                      <div className="stat-card">
                        <span>Peak Instances</span>
                        <strong>{result.elasticity.peakInstances}</strong>
                      </div>

                      <div className="stat-card">
                        <span>Money Saved</span>
                        <strong>₹{formatPrice(result.elasticity.moneySaved)}</strong>
                      </div>

                      <div className="stat-card">
                        <span>Capacity Waste</span>
                        <strong>{result.elasticity.wastePercentage}%</strong>
                      </div>

                      <div className="stat-card">
                        <span>SLA Breach Hours</span>
                        <strong>{result.elasticity.slaBreachHours}</strong>
                      </div>

                    </div>

                    <h3>Hourly Instance Requirements</h3>

                    <div className="hourly-list">
                      {(result.elasticity.hourlyResults || []).map(item => (
                        <div className="hour-row" key={item.hour}>
                          <span>Hour {item.hour}</span>

                          <div className="bar-track">
                            <div
                              className="bar"
                              style={{
                                width: `${
                                  result.elasticity.peakInstances > 0
                                    ? Math.min(
                                        100,
                                        (item.activeInstances /
                                          result.elasticity.peakInstances) * 100
                                      )
                                    : 0
                                }%`
                              }}
                            />
                          </div>

                          <strong>{item.activeInstances}</strong>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* 800 USERS SCALABILITY DASHBOARD */}
                {result.scalability && (
                  <section className="panel">
                    <p className="eyebrow">CLOUDWISE CAPACITY ANALYSIS</p>
                    <h2>800 Users Scalability Dashboard</h2>

                    <p className="muted">
                      Estimated infrastructure capacity for a workload
                      of 800 users.
                    </p>

                    <div className="stats-grid">

                      <div className="stat-card">
                        <span>Total Users</span>
                        <strong>{result.scalability.totalUsers}</strong>
                      </div>

                      <div className="stat-card">
                        <span>Required Instances</span>
                        <strong>{result.scalability.requiredInstances}</strong>
                      </div>

                      <div className="stat-card">
                        <span>Available Capacity</span>
                        <strong>{result.scalability.availableCapacity}</strong>
                      </div>

                      <div className="stat-card">
                        <span>Overload Requests</span>
                        <strong>{result.scalability.overloadRequests}</strong>
                      </div>

                    </div>

                    <h3>Scalability Configuration</h3>

                    <div className="cost-grid">

                      <div className="cost-card">
                        <h3>Target Utilisation</h3>
                        <p className="price">
                          {result.scalability.targetUtilisation}%
                        </p>
                      </div>

                      <div className="cost-card">
                        <h3>Minimum Instances</h3>
                        <p className="price">
                          {result.scalability.minimumInstances}
                        </p>
                      </div>

                      <div className="cost-card">
                        <h3>Scale-up Delay</h3>
                        <p className="price">
                          {result.scalability.scaleUpDelayHours} hour(s)
                        </p>
                      </div>

                      <div className="cost-card">
                        <h3>Capacity Per Instance</h3>
                        <p className="price">
                          {result.scalability.capacityPerInstance}
                        </p>
                      </div>

                    </div>

                    <div className="rule-card">
                      <h3>Scalability Status</h3>
                      <p>{result.scalability.status}</p>
                      <p className="muted">
                        {result.scalability.note}
                      </p>
                    </div>

                    <p className="muted">
                      Note: This result is a capacity estimate, not a
                      real concurrent-user load test.
                    </p>
                  </section>
                )}

                {/* SAVE SCENARIO */}
                <section className="panel save-panel">
                  <h2>Save Your Scenario</h2>

                  <p className="muted">
                    Store this calculation in Neon and create a shareable link.
                  </p>

                  <button
                    type="button"
                    onClick={saveScenario}
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save Scenario"}
                  </button>

                  {saveMessage && <p>{saveMessage}</p>}

                  {savedScenario && (
                    <div className="rule-card">
                      <h3>Scenario Saved!</h3>
                      <p>Scenario ID: {savedScenario.id}</p>

                      <p>
                        Share link:
                        <br />
                        {savedScenario.shareLink ||
                          `${window.location.origin}/scenario/${savedScenario.id}`}
                      </p>

                      <button
                        type="button"
                        onClick={copyShareLink}
                      >
                        Copy Share Link
                      </button>
                    </div>
                  )}
                </section>

              </>
            )}

            {/* SCENARIO COMPARISON */}
            <section className="panel comparison-panel">

              <p className="eyebrow">CLOUDWISE ANALYTICS</p>

              <h2>Scenario Comparison Dashboard</h2>

              <p className="muted">
                Compare two saved scenarios and analyze monthly cloud costs.
              </p>

              <div className="form-grid">

                <label>
                  First Scenario ID
                  <input
                    type="number"
                    min="1"
                    value={compareId1}
                    onChange={e => setCompareId1(e.target.value)}
                    placeholder="Example: 1"
                  />
                </label>

                <label>
                  Second Scenario ID
                  <input
                    type="number"
                    min="1"
                    value={compareId2}
                    onChange={e => setCompareId2(e.target.value)}
                    placeholder="Example: 2"
                  />
                </label>

              </div>

              <button
                type="button"
                onClick={compareScenarios}
                disabled={
                  compareLoading ||
                  !compareId1 ||
                  !compareId2
                }
              >
                {compareLoading ? "Comparing..." : "Compare Scenarios"}
              </button>

              {compareError && (
                <p className="error">{compareError}</p>
              )}

              {/* COMPARISON RESULTS */}
              {compareData && (
                <div className="comparison-results">

                  <h3>Visual Cost Comparison</h3>

                  <div className="comparison-legend">
                    <span>■ Scenario 1</span>
                    <span>■ Scenario 2</span>
                  </div>

                  {services.map(([name, key]) => {

                    const cost1 = getScenarioCost(compareData[0], key);
                    const cost2 = getScenarioCost(compareData[1], key);

                    const highest = Math.max(
                      cost1 ?? 0,
                      cost2 ?? 0
                    );

                    return (
                      <div className="comparison-chart-card" key={key}>

                        <h3>{name}</h3>

                        <div className="comparison-values">
                          <span>
                            Scenario 1:{" "}
                            {cost1 === null
                              ? "Not Available"
                              : `₹${formatPrice(cost1)}`}
                          </span>

                          <span>
                            Scenario 2:{" "}
                            {cost2 === null
                              ? "Not Available"
                              : `₹${formatPrice(cost2)}`}
                          </span>
                        </div>

                        <div className="compare-bar-row">
                          <span>1</span>

                          <div className="bar-track">
                            <div
                              className="compare-bar scenario-one-bar"
                              style={{
                                width:
                                  cost1 !== null && highest > 0
                                    ? `${(cost1 / highest) * 100}%`
                                    : "0%"
                              }}
                            />
                          </div>
                        </div>

                        <div className="compare-bar-row">
                          <span>2</span>

                          <div className="bar-track">
                            <div
                              className="compare-bar scenario-two-bar"
                              style={{
                                width:
                                  cost2 !== null && highest > 0
                                    ? `${(cost2 / highest) * 100}%`
                                    : "0%"
                              }}
                            />
                          </div>
                        </div>

                        <p>
                          <strong>Cost Difference:</strong>{" "}
                          {cost1 === null || cost2 === null
                            ? "Not Available"
                            : `₹${formatPrice(Math.abs(cost1 - cost2))}`}
                        </p>

                        <p>
                          <strong>Lowest Cost:</strong>{" "}
                          {cost1 === null || cost2 === null
                            ? "Insufficient Data"
                            : cost1 === cost2
                            ? "Both Equal"
                            : cost1 < cost2
                            ? compareData[0].name
                            : compareData[1].name}
                        </p>

                      </div>
                    );
                  })}

                  {/* COMPARISON SUMMARY */}
                  <div className="comparison-summary">

                    <h3>Comparison Summary</h3>

                    {compareData.map(scenario => {

                      const lowest = getLowestCost(scenario);

                      return (
                        <div key={scenario.id}>

                          <h4>{scenario.name}</h4>

                          {lowest ? (
                            <>
                              <p>
                                Lowest Cost Model:{" "}
                                <strong>{lowest[0]}</strong>
                              </p>

                              <p>
                                Monthly Cost: ₹
                                {formatPrice(
                                  getScenarioCost(scenario, lowest[1])
                                )}
                              </p>
                            </>
                          ) : (
                            <p>Cost information is not available.</p>
                          )}

                          <p>
                            Service Recommendation:{" "}
                            {scenario.result?.recommendation?.serviceModel || "Not Available"}
                          </p>

                          <p>
                            Deployment Recommendation:{" "}
                            {scenario.result?.recommendation?.deploymentModel || "Not Available"}
                          </p>

                        </div>
                      );
                    })}

                  </div>

                </div>
              )}

            </section>

          </>

        )}

      </main>

      <footer>
        CloudWise | Fundamental Cloud Computing | Problem 2
      </footer>

    </div>
  );
}

export default App;
