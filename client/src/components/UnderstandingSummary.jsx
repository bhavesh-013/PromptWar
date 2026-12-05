import { LESSON_DATA } from '../constants/learningData.js';
import ReferenceSolutionTable from './ReferenceSolutionTable.jsx';

const ASSESSMENT_TIERS = [
  {
    number: '01',
    label: 'Demonstrated Understanding',
    description: 'Correct without hints.',
  },
  {
    number: '02',
    label: 'Developing',
    description: 'Correct after hints.',
  },
  {
    number: '03',
    label: 'Getting Started',
    description: 'Required worked solution.',
  },
];

export default function UnderstandingSummary({
  session,
  isSubmitting,
  onStartNewRun,
  onReviewWorkspace,
}) {
  const summary = session.summary;
  const activeLabel = summary?.understandingLabel || session.understandingLabel;
  const workedSolution = session.referenceSolution || LESSON_DATA.referenceSolution;

  return (
    <section className="lm-summary-page" aria-labelledby="summary-heading">
      <div className="lm-page-header-row lm-summary-header-border">
        <div>
          <p className="lm-eyebrow-text">
            Understanding Summary &middot; Final Assessment &amp; Reference Solution
          </p>
          <h1 id="summary-heading" className="lm-page-title">
            {LESSON_DATA.concept}
          </h1>
        </div>

        <button type="button" className="lm-btn lm-btn-primary lm-btn-sm" onClick={onStartNewRun}>
          Start New Run
        </button>
      </div>

      <div className="lm-tiers-grid" aria-label="Assessment tiers">
        {ASSESSMENT_TIERS.map((tier) => {
          const isMatched = activeLabel === tier.label;
          const tierStateClass = activeLabel
            ? isMatched
              ? 'is-selected'
              : 'is-unselected'
            : '';

          return (
            <div key={tier.number} className={`lm-tier-card ${tierStateClass}`}>
              <div className="lm-tier-top">
                <span className="lm-mono lm-tier-num">{tier.number}</span>
                {isMatched && <span className="lm-tier-badge">Your Result</span>}
              </div>
              <h2 className="lm-tier-title">{tier.label}</h2>
              <p className="lm-tier-desc">{tier.description}</p>
            </div>
          );
        })}
      </div>

      {isSubmitting || !summary ? (
        <div className="lm-card lm-evaluating-card" role="status" aria-live="polite">
          <div className="lm-spinner-icon" aria-hidden="true">
            &#8635;
          </div>
          <h2 className="lm-evaluating-title">Evaluating your reasoning session...</h2>
          <p className="lm-evaluating-desc">
            LearnMate is assigning your understanding label and synthesizing what you understood,
            any knowledge gap, and one tailored next step.
          </p>
        </div>
      ) : (
        <>
          <div className="lm-card lm-evaluation-card">
            <div className="lm-eval-top">
              <div>
                <p className="lm-label-muted">Final Understanding Label</p>
                <h2 className="lm-eval-label-title">{summary.understandingLabel}</h2>
              </div>

              <div className="lm-eval-stats">
                <div className="lm-eval-stat">
                  <span className="lm-metric-label">Turns Used</span>
                  <span className="lm-mono lm-metric-val">{session.turnCount}/3</span>
                </div>
                <div className="lm-eval-stat">
                  <span className="lm-metric-label">Hints Used</span>
                  <span className="lm-mono lm-metric-val">{session.hintCount}/2</span>
                </div>
                <div className="lm-eval-stat">
                  <span className="lm-metric-label">Solution Revealed</span>
                  <span className="lm-mono lm-metric-val">
                    {session.showSolution ? 'Yes' : 'No'}
                  </span>
                </div>
              </div>
            </div>

            <div className="lm-eval-grid">
              <div className="lm-eval-block">
                <h3 className="lm-small-heading">Evidence-Based Feedback</h3>
                <p>{summary.evidence}</p>
              </div>

              <div className="lm-eval-block">
                <h3 className="lm-small-heading">What You Understood</h3>
                <p>{summary.whatUnderstood}</p>
              </div>

              <div className="lm-eval-block">
                <h3 className="lm-small-heading">Identified Knowledge Gap</h3>
                <p>{session.misconception || summary.knowledgeGap || 'None identified.'}</p>
              </div>

              <div className="lm-eval-block is-next-step">
                <h3 className="lm-small-heading">Next-Step Recommendation</h3>
                <p>{summary.nextStep}</p>
              </div>
            </div>
          </div>

          <div className="lm-card lm-mt-md">
            <ReferenceSolutionTable solution={workedSolution} />

            <div className="lm-summary-actions">
              <button
                type="button"
                className="lm-btn lm-btn-primary lm-btn-lg"
                onClick={onStartNewRun}
              >
                Start New Run
              </button>
              <button
                type="button"
                className="lm-btn lm-btn-outline"
                onClick={onReviewWorkspace}
              >
                Review Conversation
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
