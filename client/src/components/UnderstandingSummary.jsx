import ReferenceSolutionTable from './ReferenceSolutionTable.jsx';

const LABEL_STYLES = {
  'Demonstrated Understanding': 'lm-label-demonstrated',
  Developing: 'lm-label-developing',
  'Getting Started': 'lm-label-started',
};

export default function UnderstandingSummary({
  session,
  onStartNewRun,
  onReviewWorkspace,
}) {
  const summary = session.summary;
  if (!summary) return null;

  const badgeClass = LABEL_STYLES[summary.understandingLabel] || 'lm-label-started';

  return (
    <section className="lm-summary" aria-labelledby="summary-heading">
      <div className="lm-card lm-summary-card">
        <div className="lm-summary-top">
          <div>
            <span className="lm-section-eyebrow">Understanding Summary</span>
            <h1 id="summary-heading" className="lm-summary-title">
              Session Assessment
            </h1>
          </div>

          <span className={`lm-understanding-badge ${badgeClass}`}>
            {summary.understandingLabel}
          </span>
        </div>

        <div className="lm-summary-stats">
          <div className="lm-stat-box">
            <span className="lm-meta-label">Turns Used</span>
            <span className="lm-stat-value">{session.turnCount} / 3</span>
          </div>
          <div className="lm-stat-box">
            <span className="lm-meta-label">Hints Used</span>
            <span className="lm-stat-value">{session.hintCount} / 2</span>
          </div>
          <div className="lm-stat-box">
            <span className="lm-meta-label">Solution Revealed</span>
            <span className="lm-stat-value">{session.showSolution ? 'Yes' : 'No'}</span>
          </div>
        </div>

        <div className="lm-summary-grid">
          <div className="lm-summary-block">
            <h2 className="lm-subsection-title">Evidence Supporting Label</h2>
            <p>{summary.evidence}</p>
          </div>

          <div className="lm-summary-block">
            <h2 className="lm-subsection-title">What You Understood</h2>
            <p>{summary.whatUnderstood}</p>
          </div>

          <div className="lm-summary-block">
            <h2 className="lm-subsection-title">Identified Misconception / Knowledge Gap</h2>
            <p>{session.misconception || summary.knowledgeGap || 'None identified.'}</p>
          </div>

          <div className="lm-summary-block lm-next-step-block">
            <h2 className="lm-subsection-title">Personalized Next Step</h2>
            <p>{summary.nextStep}</p>
          </div>
        </div>

        {session.showSolution && session.referenceSolution && (
          <div className="lm-mt-md">
            <ReferenceSolutionTable solution={session.referenceSolution} />
          </div>
        )}

        <div className="lm-summary-actions">
          <button type="button" className="lm-btn lm-btn-primary lm-btn-lg" onClick={onStartNewRun}>
            Start New Run
          </button>
          <button type="button" className="lm-btn lm-btn-secondary" onClick={onReviewWorkspace}>
            Review Conversation
          </button>
        </div>
      </div>
    </section>
  );
}
