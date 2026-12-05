import { LESSON_DATA } from '../constants/learningData.js';

export default function LearningDashboard({ onStartLearning }) {
  const previewArray = LESSON_DATA.problem.array;

  return (
    <section className="lm-dashboard" aria-labelledby="dashboard-heading">
      <div className="lm-dashboard-hero">
        <p className="lm-eyebrow-text">
          LearnMate &ndash; The AI Learning Companion &middot; Teach, Don&apos;t Tell.
        </p>
        <h1 id="dashboard-heading" className="lm-hero-title">
          Learn by thinking.
          <br />
          Grow by understanding.
        </h1>
        <p className="lm-hero-subtitle">
          Your personal AI tutor helps you discover answers through questions, thoughtful hints and
          guided learning.
        </p>
      </div>

      <div className="lm-feature-card">
        <div className="lm-feature-left">
          <p className="lm-feature-meta">
            {LESSON_DATA.topic} &middot; {LESSON_DATA.level} &middot; {LESSON_DATA.estimatedTime}
          </p>
          <h2 className="lm-feature-title">{LESSON_DATA.concept}</h2>

          <div className="lm-feature-section">
            <h3 className="lm-small-heading">Learning Objective</h3>
            <p className="lm-body-muted">{LESSON_DATA.learningObjective}</p>
          </div>

          <div className="lm-feature-section">
            <h3 className="lm-small-heading">Five Things You Must Explain</h3>
            <ol className="lm-five-grid">
              {LESSON_DATA.problem.requirements.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </div>

          <div className="lm-feature-cta">
            <button
              type="button"
              className="lm-btn lm-btn-primary lm-btn-lg"
              onClick={onStartLearning}
            >
              <span>Start Learning</span>
              <span aria-hidden="true">&rarr;</span>
            </button>
          </div>
        </div>

        <div className="lm-feature-right">
          <div className="lm-preview-header">
            <span className="lm-preview-label">Practice Problem</span>
            <span className="lm-mono lm-preview-target">
              Target: {LESSON_DATA.problem.target}
            </span>
          </div>

          <div className="lm-preview-box">
            <p className="lm-mono lm-preview-array-text">
              Array: [{previewArray.join(', ')}]
            </p>

            <div className="lm-preview-tiles" aria-label="Binary Search initial array preview">
              {previewArray.map((val, idx) => {
                const isMid = idx === 4;
                const isTarget = val === LESSON_DATA.problem.target;
                let pointerLabel = '';
                if (idx === 0) pointerLabel = 'low';
                else if (idx === 4) pointerLabel = 'mid';
                else if (idx === previewArray.length - 1) pointerLabel = 'high';

                return (
                  <div key={`${val}-${idx}`} className="lm-preview-tile-col">
                    <span className="lm-mono lm-tile-idx">{idx}</span>
                    <span
                      className={`lm-tile-box ${isMid ? 'is-mid-dark' : ''} ${
                        isTarget ? 'is-target-sage' : ''
                      }`}
                    >
                      {val}
                    </span>
                    <span className="lm-mono lm-tile-ptr">{pointerLabel}</span>
                  </div>
                );
              })}
            </div>

            <div className="lm-preview-box-footer">
              <span className="lm-mono lm-formula-muted">mid = floor((low + high) / 2)</span>
              <span className="lm-mono lm-bounds-strong">low = 0, high = 8</span>
            </div>
          </div>

          <p className="lm-preview-caption">
            Step through this sorted array inside the workspace, inspect each midpoint, and explain
            every boundary update with LearnMate.
          </p>
        </div>
      </div>

      <div className="lm-stages-section">
        <h2 className="lm-stages-heading">How &ldquo;Teach, Don&apos;t Tell.&rdquo; Works</h2>

        <div className="lm-stages-grid">
          <div className="lm-stage-item">
            <h3 className="lm-stage-title">
              <svg
                className="lm-stage-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <polygon points="14.5 9.5 13 13 9.5 14.5 11 11 14.5 9.5" />
              </svg>
              <span>01. Test Your Intuition First</span>
            </h3>
            <p className="lm-stage-desc">
              Step through the sorted array and predict each midpoint before reading any worked
              solution.
            </p>
          </div>

          <div className="lm-stage-item">
            <h3 className="lm-stage-title">
              <svg
                className="lm-stage-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M9 18h6" />
                <path d="M10 22h4" />
                <path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2h6c0-.8.4-1.5 1-2A7 7 0 0 0 12 2Z" />
              </svg>
              <span>02. Reason With Guided Hints</span>
            </h3>
            <p className="lm-stage-desc">
              Explain your thinking across up to 3 turns with at most 2 progressive hints and 1
              clarifying question.
            </p>
          </div>

          <div className="lm-stage-item">
            <h3 className="lm-stage-title">
              <svg
                className="lm-stage-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
              </svg>
              <span>03. Review Your Understanding</span>
            </h3>
            <p className="lm-stage-desc">
              Receive a clear assessment label, identified knowledge gap, next-step recommendation,
              and the worked solution table.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
