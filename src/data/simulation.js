export const THRESHOLDS = {
  failureRate: 2, // %
  unacceptableReplies: 3, // %
  p95Latency: 5, // seconds
  costPerReply: 0.01, // dollars
};

export const RELEASE_RULES = [
  'Request failure rate must not exceed 2%.',
  'Unacceptable AI replies must not exceed 3%.',
  'P95 latency must not exceed 5 seconds.',
  'Average cost per reply must not exceed $0.01.',
];

export const STAGES = [
  {
    id: 0,
    label: '5%',
    trafficPercent: 5,
    dailyTickets: 1000,
    metrics: {
      failureRate: 0.5,
      unacceptableReplies: 1.2,
      p95Latency: 2.1,
      costPerReply: 0.006,
    },
    correctDecision: 'continue',
  },
  {
    id: 1,
    label: '25%',
    trafficPercent: 25,
    dailyTickets: 5000,
    metrics: {
      failureRate: 0.8,
      unacceptableReplies: 2.4,
      p95Latency: 3.2,
      costPerReply: 0.007,
    },
    correctDecision: 'continue',
  },
  {
    id: 2,
    label: '50%',
    trafficPercent: 50,
    dailyTickets: 10000,
    metrics: {
      failureRate: 1.1,
      unacceptableReplies: 4.8,
      p95Latency: 3.8,
      costPerReply: 0.008,
    },
    correctDecision: 'rollback',
  },
  {
    id: 3,
    label: '100%',
    trafficPercent: 100,
    dailyTickets: 20000,
    metrics: null,
    correctDecision: null,
  },
];

export const METRIC_DEFS = [
  {
    key: 'failureRate',
    label: 'Failure Rate',
    thresholdKey: 'failureRate',
    format: (v) => `${v}%`,
    thresholdLabel: '≤ 2%',
  },
  {
    key: 'unacceptableReplies',
    label: 'Unacceptable Replies',
    thresholdKey: 'unacceptableReplies',
    format: (v) => `${v}%`,
    thresholdLabel: '≤ 3%',
  },
  {
    key: 'p95Latency',
    label: 'P95 Latency',
    thresholdKey: 'p95Latency',
    format: (v) => `${v}s`,
    thresholdLabel: '≤ 5s',
  },
  {
    key: 'costPerReply',
    label: 'Cost per Reply',
    thresholdKey: 'costPerReply',
    format: (v) => `$${v.toFixed(3)}`,
    thresholdLabel: '≤ $0.01',
  },
];

export function evaluateMetrics(metrics) {
  return {
    failureRate: metrics.failureRate <= THRESHOLDS.failureRate,
    unacceptableReplies:
      metrics.unacceptableReplies <= THRESHOLDS.unacceptableReplies,
    p95Latency: metrics.p95Latency <= THRESHOLDS.p95Latency,
    costPerReply: metrics.costPerReply <= THRESHOLDS.costPerReply,
  };
}

export function getFeedback(stageIndex, decision, paused) {
  const stage = STAGES[stageIndex];
  const isEarly = stageIndex < 2;

  if (decision === 'continue') {
    if (isEarly) {
      return {
        type: 'success',
        title: 'Correct — Continue Rollout',
        body: `All release criteria are within agreed thresholds at ${stage.label} traffic. Advancing the canary is the evidence-based next step.`,
      };
    }
    return {
      type: 'error',
      title: 'Incorrect — Do Not Continue',
      body: 'Unacceptable AI replies are at 4.8%, which exceeds the 3% stop rule. Continuing would expose more users to poor-quality responses. Choose Pause or Roll Back.',
    };
  }

  if (decision === 'pause') {
    if (isEarly) {
      return {
        type: 'caution',
        title: 'Cautious — But Not Required',
        body: 'Pausing is a careful instinct, but every agreed metric currently meets its threshold. You may continue the rollout, or stay paused and then resume when ready.',
      };
    }
    return {
      type: 'partial',
      title: 'Good Instinct — Pause',
      body: 'Pausing stops further traffic increases while the 4.8% unacceptable-reply breach is investigated. Traffic remains at 50% until you roll back to the previous verified version.',
    };
  }

  if (decision === 'rollback') {
    if (isEarly) {
      return {
        type: 'error',
        title: 'Premature Rollback',
        body: 'All metrics are within thresholds. Rolling back now would abandon a healthy canary without evidence of a stop-rule breach.',
      };
    }
    if (paused) {
      return {
        type: 'success',
        title: 'Activity Complete — Rolled Back',
        body: 'After pausing to investigate, you correctly restored traffic to the previous verified model. The 100% stage was never reached — protecting users from the quality breach.',
      };
    }
    return {
      type: 'success',
      title: 'Correct — Roll Back',
      body: 'Unacceptable replies (4.8%) breach the 3% stop rule. Rolling back restores all traffic to the previous verified version. The 100% stage remains unreached.',
    };
  }

  return null;
}
