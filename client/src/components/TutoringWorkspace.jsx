import { useEffect, useRef } from 'react';
import { INITIAL_TUTOR_MESSAGE, LESSON_DATA } from '../constants/learningData.js';
import ReferenceSolutionTable from './ReferenceSolutionTable.jsx';

const HINT_BADGE_LABELS = {
  clarifying_question: 'Clarifying Question',
  hint_1: 'Hint 1',
  hint_2: 'Hint 2',
};

export default function TutoringWorkspace({
  session,
  draftAnswer,
  onDraftChange,
  onSubmitAnswer,
  onRetryWithGemini,
  onUseFallback,
  onShowSolution,
  onViewSummary,
  isSubmitting,
  apiError,
}) {
  const chatEndRef = useRef(null);
  const messages = [INITIAL_TUTOR_MESSAGE, ...session.conversationHistory];

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [session.conversationHistory.length, isSubmitting]);

  function handleFormSubmit(event) {
    event.preventDefault();
    if (isSubmitting || session.sessionComplete) return;
    onSubmitAnswer();
  }

  function handleKeyDown(event) {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      if (!isSubmitting && !session.sessionComplete) {
        onSubmitAnswer();
      }
    }
  }

  return (
    <section className="lm-workspace" aria-labelledby="workspace-heading">
      <div className="lm-workspace-header">
        <span className="lm-section-eyebrow">{LESSON_DATA.topic}</span>
        <h1 id="workspace-heading" className="lm-workspace-title">
          {LESSON_DATA.concept}
        </h1>
      </div>

      <aside className="lm-workspace-sidebar">
        <div className="lm-card">
          <div className="lm-card-header-row">
            <span className="lm-pill lm-pill-sage">Practice Problem</span>
            <span className="lm-mono lm-target-pill">Target: {LESSON_DATA.problem.target}</span>
          </div>

          <p className="lm-problem-intro">Sorted array (0-indexed):</p>
          <div className="lm-array-strip" aria-label="Sorted input array">
            {LESSON_DATA.problem.array.map((value, idx) => (
              <span key={`${value}-${idx}`} className="lm-array-cell">
                {value}
              </span>
            ))}
          </div>

          <h2 className="lm-subsection-title">What you must explain</h2>
          <ol className="lm-req-list">
            {LESSON_DATA.problem.requirements.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </div>

        <div className="lm-card lm-card-sage">
          <h2 className="lm-card-title">Binary Search Concept Notes</h2>
          <ul className="lm-notes-list">
            {LESSON_DATA.conceptNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      </aside>

      <div className="lm-workspace-main">
        <div className="lm-card lm-chat-card">
          <div className="lm-status-bar">
            <div className="lm-status-metrics">
              <span className="lm-counter-pill" data-testid="turn-counter">
                Turn {session.turnCount} / 3
              </span>
              <span className="lm-counter-pill" data-testid="hint-counter">
                Hints {session.hintCount} / 2
              </span>
              <span className="lm-counter-pill lm-counter-subtle">
                Clarifying Q: {session.clarificationUsed ? 'Used' : 'Available'}
              </span>
            </div>

            {session.sessionComplete && (
              <button
                type="button"
                className="lm-btn lm-btn-primary lm-btn-sm"
                onClick={onViewSummary}
              >
                View Understanding Summary
              </button>
            )}
          </div>

          <div className="lm-chat-log" role="log" aria-live="polite">
            {messages.map((msg, index) => {
              const isStudent = msg.role === 'student';
              const hintLabel = msg.hintType ? HINT_BADGE_LABELS[msg.hintType] : null;
              const isRedirect =
                msg.intent === 'off_topic' ||
                msg.intent === 'prompt_injection' ||
                msg.intent === 'empty';

              return (
                <div
                  key={`${msg.role}-${msg.turn}-${index}`}
                  className={`lm-msg ${isStudent ? 'lm-msg-student' : 'lm-msg-tutor'}`}
                >
                  <div className="lm-msg-meta">
                    <span className="lm-msg-author">
                      {isStudent ? 'You' : 'LearnMate Tutor'}
                    </span>
                    <div className="lm-msg-tags">
                      {msg.turn > 0 && <span className="lm-msg-tag">Turn {msg.turn}</span>}
                      {hintLabel && <span className="lm-msg-tag lm-tag-sage">{hintLabel}</span>}
                      {isRedirect && (
                        <span className="lm-msg-tag lm-tag-warn">Redirect</span>
                      )}
                      {msg.source === 'fallback' && (
                        <span className="lm-msg-tag lm-tag-fallback">
                          Rule-Based Fallback
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="lm-msg-body">{msg.content}</p>
                </div>
              );
            })}

            {isSubmitting && (
              <div className="lm-msg lm-msg-tutor lm-msg-loading">
                <div className="lm-msg-meta">
                  <span className="lm-msg-author">LearnMate Tutor</span>
                </div>
                <p className="lm-msg-body">Evaluating your reasoning...</p>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {session.showSolution && session.referenceSolution && (
            <ReferenceSolutionTable solution={session.referenceSolution} />
          )}

          {apiError && (
            <div className="lm-error-banner" role="alert">
              <div className="lm-error-content">
                <strong>AI Tutor Unavailable:</strong> {apiError.message}
                <p className="lm-error-sub">
                  Your session progress (Turn {session.turnCount} / 3) and draft answer have been
                  preserved.
                </p>
              </div>
              <div className="lm-error-actions">
                <button
                  type="button"
                  className="lm-btn lm-btn-primary lm-btn-sm"
                  disabled={isSubmitting}
                  onClick={onRetryWithGemini}
                >
                  Retry Gemini
                </button>
                {apiError.fallbackAvailable && (
                  <button
                    type="button"
                    className="lm-btn lm-btn-secondary lm-btn-sm"
                    disabled={isSubmitting}
                    onClick={onUseFallback}
                  >
                    Use Rule-Based Fallback
                  </button>
                )}
              </div>
            </div>
          )}

          <form className="lm-input-area" onSubmit={handleFormSubmit}>
            <label htmlFor="student-answer-input" className="lm-input-label">
              Your Binary Search Explanation
            </label>
            <textarea
              id="student-answer-input"
              className="lm-textarea"
              rows={4}
              value={draftAnswer}
              onChange={(e) => onDraftChange(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isSubmitting || session.sessionComplete}
              placeholder={
                session.sessionComplete
                  ? 'Session complete. View your Understanding Summary or start a new run.'
                  : 'Explain initial low & high, each mid index and arr[mid], how low/high updates, final index, and number of middle elements inspected...'
              }
            />

            <div className="lm-input-footer">
              <span className="lm-shortcut-hint">
                {session.sessionComplete
                  ? 'Maximum turns reached or session completed.'
                  : 'Every submission counts as 1 turn. Press Cmd/Ctrl + Enter to submit.'}
              </span>

              <div className="lm-action-buttons">
                <button
                  type="button"
                  className="lm-btn lm-btn-secondary"
                  disabled={isSubmitting || session.sessionComplete}
                  onClick={onShowSolution}
                >
                  Show Solution
                </button>
                <button
                  type="submit"
                  className="lm-btn lm-btn-primary"
                  disabled={isSubmitting || session.sessionComplete}
                >
                  {isSubmitting ? 'Submitting...' : 'Submit'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
