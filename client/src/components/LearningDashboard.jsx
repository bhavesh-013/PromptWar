import { LESSON_DATA } from '../constants/learningData.js';

export default function LearningDashboard({ onStartLearning }) {
  return (
    <section className="lm-dashboard" aria-labelledby="dashboard-heading">
      <div className="lm-hero-card">
        <div className="lm-badge-row">
          <span className="lm-pill lm-pill-sage">{LESSON_DATA.topic}</span>
          <span className="lm-pill lm-pill-outline">{LESSON_DATA.level}</span>
          <span className="lm-pill lm-pill-outline">{LESSON_DATA.estimatedTime}</span>
        </div>

        <h1 id="dashboard-heading" className="lm-hero-title">
          Learn by thinking. Grow by understanding.
        </h1>
        <p className="lm-hero-subtitle">
          Your personal AI tutor helps you discover answers through questions, thoughtful hints and
          guided learning.
        </p>

        <div className="lm-meta-grid">
          <div className="lm-meta-item">
            <span className="lm-meta-label">Topic</span>
            <span className="lm-meta-value">{LESSON_DATA.topic}</span>
          </div>
          <div className="lm-meta-item">
            <span className="lm-meta-label">Concept</span>
            <span className="lm-meta-value">{LESSON_DATA.concept}</span>
          </div>
          <div className="lm-meta-item">
            <span className="lm-meta-label">Level</span>
            <span className="lm-meta-value">{LESSON_DATA.level}</span>
          </div>
          <div className="lm-meta-item">
            <span className="lm-meta-label">Estimated time</span>
            <span className="lm-meta-value">{LESSON_DATA.estimatedTime}</span>
          </div>
        </div>

        <div className="lm-objective-box">
          <h2 className="lm-section-eyebrow">Learning Objective</h2>
          <p className="lm-objective-text">{LESSON_DATA.learningObjective}</p>
        </div>

        <div className="lm-hero-actions">
          <button type="button" className="lm-btn lm-btn-primary lm-btn-lg" onClick={onStartLearning}>
            Start Learning
          </button>
          <span className="lm-helper-note">
            3 guided turns &middot; Up to 2 progressive hints &middot; Concept-grounded feedback
          </span>
        </div>
      </div>

      <div className="lm-dashboard-aside">
        <div className="lm-card lm-card-sage">
          <h2 className="lm-card-title">How LearnMate Works</h2>
          <ul className="lm-how-list">
            <li>
              <strong>1. Reason first:</strong> Study the Binary Search concept card and trace the
              practice problem in your own words.
            </li>
            <li>
              <strong>2. Guided discovery:</strong> Receive a clarifying question or progressive
              hints instead of immediate spoilers.
            </li>
            <li>
              <strong>3. Clear summary:</strong> Review what you understood, any misconception
              found, and one focused next step.
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
