
const RATES = {
  iaas: {
    small: { price: 4, capacity: 100 },
    medium: { price: 8, capacity: 200 },
    large: { price: 16, capacity: 400 }
  },
  paas: { price: 6, capacity: 150 },
  saas: { pricePerUser: 150 },
  storage: 2,
  dataTransfer: 5,
  targetUtilisation: 0.70,
  minimumInstances: 1,
  scaleUpDelayHours: 1
};

const HOURS_PER_DAY = 24;
const DAYS_PER_MONTH = 30;
const HOURS_PER_MONTH = 720;

function getInstances(requests, capacity) {
  return Math.max(
    RATES.minimumInstances,
    Math.ceil(
      requests / (capacity * RATES.targetUtilisation)
    )
  );
}

// Monthly cost calculation
function calculateCosts(workload) {
  const {
    users,
    trafficCurve,
    storageGB,
    dataOutGB
  } = workload;

  const storageCost = storageGB * RATES.storage;
  const transferCost = dataOutGB * RATES.dataTransfer;

  // On-demand IaaS
  let iaasDailyCompute = 0;

  trafficCurve.forEach(requests => {
    const costs = Object.values(RATES.iaas).map(vm => {
      const instances = getInstances(requests, vm.capacity);
      return instances * vm.price;
    });

    iaasDailyCompute += Math.min(...costs);
  });

  const iaasCompute = iaasDailyCompute * DAYS_PER_MONTH;

  // Reserved IaaS
  const peakTraffic = Math.max(...trafficCurve);

  const reservedOptions = Object.values(RATES.iaas).map(vm => {
    const instances = getInstances(peakTraffic, vm.capacity);
    return instances * vm.price * 0.60 * HOURS_PER_MONTH;
  });

  const reservedCompute = Math.min(...reservedOptions);

  // PaaS
  const paasDailyCompute = trafficCurve.reduce(
    (total, requests) => {
      return total +
        getInstances(requests, RATES.paas.capacity) *
        RATES.paas.price;
    },
    0
  );

  const paasCompute = paasDailyCompute * DAYS_PER_MONTH;

  // SaaS
  const saasCompute = users * RATES.saas.pricePerUser;

  // On-premise
  const onPremiseCompute = (240000 / 36) + 3000;

  return {
    iaas: {
      compute: iaasCompute,
      storage: storageCost,
      transfer: transferCost,
      total: iaasCompute + storageCost + transferCost
    },
    reservedIaas: {
      compute: reservedCompute,
      storage: storageCost,
      transfer: transferCost,
      total: reservedCompute + storageCost + transferCost
    },
    paas: {
      compute: paasCompute,
      storage: storageCost,
      transfer: transferCost,
      total: paasCompute + storageCost + transferCost
    },
    saas: {
      compute: saasCompute,
      storage: storageCost,
      transfer: transferCost,
      total: saasCompute + storageCost + transferCost
    },
    onPremise: {
      compute: onPremiseCompute,
      storage: storageCost,
      transfer: transferCost,
      total: onPremiseCompute + storageCost + transferCost
    }
  };
}

// Elasticity simulation
function simulateElasticity(trafficCurve) {
  const capacity = RATES.paas.capacity;
  const pricePerHour = RATES.paas.price;

  const hourlyRequired = trafficCurve.map(requests =>
    getInstances(requests, capacity)
  );

  const peakInstances = Math.max(...hourlyRequired);

  let previousDesired = RATES.minimumInstances;
  let autoscalingCost = 0;
  let slaBreachHours = 0;
  let totalRequired = 0;
  let totalFixedCapacity = 0;

  const hourlyResults = trafficCurve.map((requests, hour) => {
    const required = hourlyRequired[hour];

    const activeInstances = Math.min(
      required,
      previousDesired
    );

    if (activeInstances < required) {
      slaBreachHours++;
    }

    autoscalingCost += activeInstances * pricePerHour;
    totalRequired += required;
    totalFixedCapacity += peakInstances;

    const result = {
      hour,
      requests,
      requiredInstances: required,
      activeInstances,
      fixedInstances: peakInstances
    };

    previousDesired = required;

    return result;
  });

  const fixedCost =
    peakInstances * HOURS_PER_DAY * pricePerHour;

  const wastePercentage = totalFixedCapacity > 0
    ? ((totalFixedCapacity - totalRequired) /
        totalFixedCapacity) * 100
    : 0;

  return {
    peakInstances,
    fixedCost,
    autoscalingCost,
    moneySaved: fixedCost - autoscalingCost,
    wastePercentage: Number(wastePercentage.toFixed(2)),
    slaBreachHours,
    hourlyResults
  };
}

// 800 Users Scalability Simulation
function simulateScalability(workload) {
  const totalUsers = 800;
  const requestsPerUser = 1;

  const totalRequests = totalUsers * requestsPerUser;

  const capacityPerInstance =
    RATES.paas.capacity * RATES.targetUtilisation;

  const requiredInstances = getInstances(
    totalRequests,
    RATES.paas.capacity
  );

  const availableCapacity =
    requiredInstances * capacityPerInstance;

  const overloadRequests = Math.max(
    0,
    totalRequests - availableCapacity
  );

  return {
    totalUsers,
    totalRequests,
    targetUtilisation: RATES.targetUtilisation * 100,
    minimumInstances: RATES.minimumInstances,
    scaleUpDelayHours: RATES.scaleUpDelayHours,
    capacityPerInstance,
    requiredInstances,
    availableCapacity,
    overloadRequests,
    status: overloadRequests === 0
      ? "Capacity sufficient for this simulated workload"
      : "Additional capacity required",
    note: "This is a capacity estimate, not a real load test."
  };
}

// Cloud recommendation engine
function recommendCloud(workload) {
  const {
    needsOSControl = false,
    dataMustStayOnCampus = false,
    usesReadyMadeSoftware = false,
    requiresPublicAccess = false
  } = workload;

  let serviceModel;
  let serviceReason;

  if (needsOSControl) {
    serviceModel = "IaaS";
    serviceReason =
      "OS-level control is required. IaaS provides control over virtual machines and operating systems.";
  } else if (usesReadyMadeSoftware) {
    serviceModel = "SaaS";
    serviceReason =
      "Ready-made software is sufficient, so a SaaS subscription is suitable.";
  } else {
    serviceModel = "PaaS";
    serviceReason =
      "A managed application platform reduces infrastructure management while supporting custom applications.";
  }

  let deploymentModel;
  let deploymentReason;

  if (dataMustStayOnCampus && requiresPublicAccess) {
    deploymentModel = "Hybrid";
    deploymentReason =
      "Sensitive data stays on campus while public-facing services can use public cloud resources.";
  } else if (dataMustStayOnCampus) {
    deploymentModel = "Private";
    deploymentReason =
      "Data must remain on campus, so a private deployment is recommended.";
  } else {
    deploymentModel = "Public";
    deploymentReason =
      "No campus-only data restriction was specified, so public cloud is suitable.";
  }

  return {
    serviceModel,
    serviceReason,
    deploymentModel,
    deploymentReason
  };
}

module.exports = {
  calculateCosts,
  getInstances,
  simulateElasticity,
  simulateScalability,
  recommendCloud
};
