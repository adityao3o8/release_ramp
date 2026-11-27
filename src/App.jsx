import { useState } from 'react';
import {
  STAGES,
  RELEASE_RULES,
  METRIC_DEFS,
  THRESHOLDS,
  evaluateMetrics,
  getFeedback,
} from './data/simulation';
import './App.css';

const INITIAL = {
  stageIndex: 0,
  paused: false,
  completed: false,
  feedback: null,
  lastDecision: null,
};

function ProgressIndicator({ stageIndex, completed }) {
  return (
    <div className="progress" role="list" aria-label="Release stages">
      {STAGES.map((stage, i) => {
        let status = 'upcoming';
        if (completed && i <= 2) status = i === 2 ? 'rollback' : 'done';
        else if (i < stageIndex) status = 'done';
        else if (i === stageIndex) status = 'current';

        return (
          <div key={stage.label} className="progress-step" role="listitem">
            <div className={`progress-dot ${status}`}>
              {status === 'done' ? '✓' : status === 'rollback' ? '↩' : stage.label}
            </div>
            <span className={`progress-label ${status === 'current' ? 'active' : ''}`}>
              {stage.label}
            </span>
            {i < STAGES.length - 1 && (
              <div
                className={`progress-line ${i < stageIndex || (completed && i < 2) ? 'filled' : ''}`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function MetricCards({ metrics }) {
  const results = evaluateMetrics(metrics);

  return (
    <div className="metrics">
      {METRIC_DEFS.map((def) => {
        const value = metrics[def.key];
        const ok = results[def.key];
        return (
          <div key={def.key} className={`metric-card ${ok ? 'ok' : 'breach'}`}>
            <div className="metric-header">
              <span className="metric-label">{def.label}</span>
              <span className={`metric-badge ${ok ? 'ok' : 'breach'}`}>
                {ok ? 'OK' : 'BREACH'}
              </span>
            </div>
            <div className="metric-value">{def.format(value)}</div>
            <div className="metric-threshold">Limit: {def.thresholdLabel}</div>
          </div>
        );
      })}
    </div>
  );
}

function App() {
  const [state, setState] = useState(INITIAL);
  const stage = STAGES[state.stageIndex];
  const showDecisions = !state.completed && stage.metrics;

  const handleDecision = (decision) => {
    if (state.completed) return;

    const feedback = getFeedback(state.stageIndex, decision, state.paused);
    const isEarly = state.stageIndex < 2;

    if (decision === 'continue' && isEarly) {
      setState((s) => ({
        ...s,
        stageIndex: s.stageIndex + 1,
        paused: false,
        feedback,
        lastDecision: decision,
      }));
      return;
    }

    if (decision === 'continue' && !isEarly) {
      setState((s) => ({
        ...s,
        feedback,
        lastDecision: decision,
      }));
      return;
    }

    if (decision === 'pause') {
      setState((s) => ({
        ...s,
        paused: true,
        feedback,
        lastDecision: decision,
      }));
      return;
    }

    if (decision === 'rollback') {
      if (isEarly) {
        setState((s) => ({
          ...s,
          feedback,
          lastDecision: decision,
        }));
        return;
      }
      setState((s) => ({
        ...s,
        completed: true,
        paused: false,
        feedback,
        lastDecision: decision,
      }));
    }
  };

  const reset = () => setState(INITIAL);

  return (
    <div className="app">
      <header className="header">
        <h1>PromptPilot — Release Ramp</h1>
        <p className="subtitle">
          PromptPilot handles 20,000 support tickets daily. Guide a canary release of a new AI
          model using evidence-based stop rules.
        </p>
      </header>

      <section className="rules" aria-label="Release rules">
        <h2>Release Rules</h2>
        <ul>
          {RELEASE_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
        <p className="rules-note">Illustrative thresholds for this exercise.</p>
      </section>

      <ProgressIndicator stageIndex={state.stageIndex} completed={state.completed} />

      <div className="status-bar">
        {state.completed ? (
          <>
            <span className="status-pill rollback">Rolled back</span>
            <span>
              Traffic restored to previous verified version · Canary stopped at 50%
            </span>
          </>
        ) : (
          <>
            <span className={`status-pill ${state.paused ? 'paused' : 'active'}`}>
              {state.paused ? 'Paused' : 'Live canary'}
            </span>
            <span>
              Current allocation:{' '}
              <strong>
                {stage.trafficPercent}% · {stage.dailyTickets.toLocaleString()} tickets/day
              </strong>
            </span>
          </>
        )}
      </div>

      {stage.metrics && !state.completed && <MetricCards metrics={stage.metrics} />}

      {state.completed && (
        <div className="completion-banner">
          <strong>Simulation complete.</strong> You protected users by rolling back when
          unacceptable replies exceeded {THRESHOLDS.unacceptableReplies}%. The 100% stage was
          never reached.
        </div>
      )}

      {showDecisions && (
        <div className="decisions">
          <button
            type="button"
            className="btn btn-continue"
            onClick={() => handleDecision('continue')}
            disabled={state.paused && state.stageIndex >= 2}
            title={
              state.paused && state.stageIndex >= 2
                ? 'Traffic increases are blocked while paused — roll back instead'
                : undefined
            }
          >
            Continue Rollout
          </button>
          <button
            type="button"
            className="btn btn-pause"
            onClick={() => handleDecision('pause')}
            disabled={state.paused}
          >
            Pause and Investigate
          </button>
          <button
            type="button"
            className="btn btn-rollback"
            onClick={() => handleDecision('rollback')}
          >
            Roll Back
          </button>
        </div>
      )}

      {state.feedback && (
        <div className={`feedback feedback-${state.feedback.type}`} role="status">
          <strong>{state.feedback.title}</strong>
          <p>{state.feedback.body}</p>
        </div>
      )}

      <div className="footer-actions">
        <button type="button" className="btn btn-reset" onClick={reset}>
          Reset Simulation
        </button>
      </div>
    </div>
  );
}

export default App;
