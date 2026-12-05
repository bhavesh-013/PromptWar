export default function Footer({ sessionComplete, onNavigate }) {
  return (
    <footer className="lm-footer">
      <div className="lm-footer-inner">
        <p className="lm-footer-brand">
          LearnMate &ndash; The AI Learning Companion &middot; Teach, Don&apos;t Tell.
        </p>

        <div className="lm-footer-links">
          <button
            type="button"
            className="lm-footer-link"
            onClick={() => onNavigate('dashboard')}
          >
            Dashboard
          </button>
          <button
            type="button"
            className="lm-footer-link"
            onClick={() => onNavigate('workspace')}
          >
            Tutoring Workspace
          </button>
          <button
            type="button"
            className="lm-footer-link"
            disabled={!sessionComplete}
            onClick={() => onNavigate('summary')}
          >
            Understanding Summary
          </button>
        </div>
      </div>
    </footer>
  );
}
