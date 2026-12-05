export default function Header({ currentSection, sessionComplete, onNavigate, onStartLearning }) {
  const links = [
    { id: 'dashboard', label: 'Dashboard', disabled: false },
    { id: 'workspace', label: 'Tutoring Workspace', disabled: false },
    { id: 'summary', label: 'Understanding Summary', disabled: !sessionComplete },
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
          LearnMate
        </button>

        <nav className="lm-nav" aria-label="Learning sections">
          {links.map((link) => {
            const isActive = currentSection === link.id;
            return (
              <button
                key={link.id}
                type="button"
                className={`lm-nav-link ${isActive ? 'is-active' : ''}`}
                disabled={link.disabled}
                onClick={() => onNavigate(link.id)}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        <div className="lm-header-cta">
          {currentSection === 'workspace' && sessionComplete ? (
            <button
              type="button"
              className="lm-btn lm-btn-primary lm-btn-sm"
              onClick={() => onNavigate('summary')}
            >
              Review Summary
            </button>
          ) : (
            <button
              type="button"
              className="lm-btn lm-btn-primary lm-btn-sm"
              onClick={onStartLearning}
            >
              Start Learning
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
