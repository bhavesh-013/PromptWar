export default function Header({ currentSection, sessionComplete, onNavigate, onNewRun }) {
  const steps = [
    { id: 'dashboard', label: '1. Dashboard' },
    { id: 'workspace', label: '2. Tutor Workspace' },
    { id: 'summary', label: '3. Summary', disabled: !sessionComplete },
  ];

  return (
    <header className="lm-header">
      <div className="lm-header-inner">
        <button
          type="button"
          className="lm-brand"
          onClick={() => onNavigate('dashboard')}
          aria-label="LearnMate Home"
        >
          <span className="lm-brand-mark" aria-hidden="true">
            LM
          </span>
          <span className="lm-brand-text">
            <span className="lm-brand-name">LearnMate</span>
            <span className="lm-brand-tagline">Teach, Don&apos;t Tell.</span>
          </span>
        </button>

        <nav className="lm-nav" aria-label="Learning sections">
          {steps.map((step) => {
            const isActive = currentSection === step.id;
            return (
              <button
                key={step.id}
                type="button"
                className={`lm-nav-pill ${isActive ? 'is-active' : ''}`}
                disabled={step.disabled}
                onClick={() => onNavigate(step.id)}
              >
                {step.label}
              </button>
            );
          })}
        </nav>

        <button type="button" className="lm-btn lm-btn-ghost lm-header-reset" onClick={onNewRun}>
          Start New Run
        </button>
      </div>
    </header>
  );
}
