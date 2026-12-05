import { useEffect, useRef, useState } from 'react';
import {
  INITIAL_TUTOR_MESSAGE,
  LESSON_DATA,
  SUGGESTED_CHIPS,
} from '../constants/learningData.js';
import ReferenceSolutionTable from './ReferenceSolutionTable.jsx';

const HINT_BADGE_LABELS = {
  clarifying_question: 'Clarifying Question',
  hint_1: 'Hint 1',
  hint_2: 'Hint 2',
};

const INITIAL_LAB_SNAPSHOT = {
  low: 0,
  high: LESSON_DATA.problem.array.length - 1,
  inspectedIndices: [],
  stepLogs: [],
  foundIndex: null,
  explanation:
    'Initial bounds: low = 0, high = 8. Since low <= high, compute mid = floor((low + high) / 2) and click Inspect mid or that index in the array.',
};

export default function TutoringWorkspace({
  session,
  draftAnswer,
  onDraftChange,
  onSubmitAnswer,
  onRetryWithGemini,
  onUseFallback,
  onShowSolution,
  onStartNewRun,
  onViewSummary,
  isSubmitting,
  apiError,
}) {
  const [notesExpanded, setNotesExpanded] = useState(true);
  const [labHistory, setLabHistory] = useState([INITIAL_LAB_SNAPSHOT]);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  const messages = [INITIAL_TUTOR_MESSAGE, ...session.conversationHistory];
  const arr = LESSON_DATA.problem.array;
  const target = LESSON_DATA.problem.target;

  const currentLab = labHistory[labHistory.length - 1];
  const isLabFinished = currentLab.foundIndex !== null || currentLab.low > currentLab.high;
  const nextMid = isLabFinished ? null : Math.floor((currentLab.low + currentLab.high) / 2);
  const conditionText =
    currentLab.foundIndex !== null
      ? 'found'
      : currentLab.low <= currentLab.high
      ? 'low <= high'
      : 'low > high';

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [session.conversationHistory.length, isSubmitting]);

  function handleInspectMid() {
    if (nextMid === null) return;
    const val = arr[nextMid];
    const iteration = currentLab.stepLogs.length + 1;
    const updatedInspected = [...currentLab.inspectedIndices, nextMid];

    if (val === target) {
      const logLine = `Iteration ${iteration}: low=${currentLab.low}, high=${currentLab.high}, mid=${nextMid}, arr[${nextMid}]=${val} == ${target} (found at index ${nextMid}).`;
      setLabHistory((prev) => [
        ...prev,
        {
          low: currentLab.low,
          high: currentLab.high,
          inspectedIndices: updatedInspected,
          stepLogs: [...currentLab.stepLogs, logLine],
          foundIndex: nextMid,
          explanation: `Iteration ${iteration}: mid = ${nextMid}, arr[${nextMid}] = ${val} equals target ${target}. Target found at index ${nextMid} with ${updatedInspected.length} middle element(s) inspected.`,
        },
      ]);
      return;
    }

    if (val < target) {
      const nextLow = nextMid + 1;
      const logLine = `Iteration ${iteration}: low=${currentLab.low}, high=${currentLab.high}, mid=${nextMid}, arr[${nextMid}]=${val} < ${target}, so update low=${nextLow}.`;
      setLabHistory((prev) => [
        ...prev,
        {
          low: nextLow,
          high: currentLab.high,
          inspectedIndices: updatedInspected,
          stepLogs: [...currentLab.stepLogs, logLine],
          foundIndex: null,
          explanation: `Iteration ${iteration}: mid = ${nextMid}, arr[${nextMid}] = ${val} is smaller than ${target}. Update low = mid + 1 = ${nextLow} while high stays ${currentLab.high}.`,
        },
      ]);
      return;
    }

    const nextHigh = nextMid - 1;
    const logLine = `Iteration ${iteration}: low=${currentLab.low}, high=${currentLab.high}, mid=${nextMid}, arr[${nextMid}]=${val} > ${target}, so update high=${nextHigh}.`;
    setLabHistory((prev) => [
      ...prev,
      {
        low: currentLab.low,
        high: nextHigh,
        inspectedIndices: updatedInspected,
        stepLogs: [...currentLab.stepLogs, logLine],
        foundIndex: null,
        explanation: `Iteration ${iteration}: mid = ${nextMid}, arr[${nextMid}] = ${val} is greater than ${target}. Update high = mid - 1 = ${nextHigh} while low stays ${currentLab.low}.`,
      },
    ]);
  }

  function handleUndoLab() {
    setLabHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }

  function handleResetLab() {
    setLabHistory([INITIAL_LAB_SNAPSHOT]);
  }

  function handleCheckStepsWithTutor() {
    if (session.sessionComplete) return;

    if (currentLab.stepLogs.length === 0) {
      if (!draftAnswer.trim()) {
        onDraftChange('Initially low = 0 and high = 8. ');
      }
      inputRef.current?.focus();
      return;
    }

    const summaryLine =
      currentLab.foundIndex !== null
        ? ` Final index = ${currentLab.foundIndex}, and ${currentLab.inspectedIndices.length} middle elements were inspected.`
        : '';
    onDraftChange(`Initially low = 0 and high = 8. ${currentLab.stepLogs.join(' ')}${summaryLine}`);
    inputRef.current?.focus();
  }

  function handleNewRunClick() {
    handleResetLab();
    onStartNewRun();
  }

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
    <section className="lm-workspace-page" aria-labelledby="workspace-heading">
      <div className="lm-page-header-row">
        <div>
          <p className="lm-eyebrow-text">AI Tutoring Workspace &middot; Teach, Don&apos;t Tell.</p>
          <h1 id="workspace-heading" className="lm-page-title">
            {LESSON_DATA.concept}
          </h1>
        </div>

        <button
          type="button"
          className="lm-pill-btn-sage"
          disabled={!session.sessionComplete}
          onClick={onViewSummary}
        >
          <span>Understanding Summary</span>
          <span aria-hidden="true">&rarr;</span>
        </button>
      </div>

      <div className="lm-sage-banner">
        <div className="lm-mono lm-sage-banner-left">
          <span>Array: [{arr.join(', ')}]</span>
          <span className="lm-banner-target">Target: {target}</span>
        </div>
        <p className="lm-sage-banner-right">
          Explain initial bounds, every mid &amp; element, updates, final index, and inspected
          count.
        </p>
      </div>

      <div className="lm-workspace-grid">
        {/* LEFT COLUMN */}
        <div className="lm-workspace-left">
          <div className="lm-card">
            <div className="lm-problem-top">
              <div>
                <p className="lm-label-muted">Practice Problem</p>
                <div className="lm-problem-array-row">
                  <span className="lm-mono lm-problem-array-text">
                    Array: [{arr.join(', ')}]
                  </span>
                  <span className="lm-mono lm-target-chip">Target: {target}</span>
                </div>
              </div>

              <div className="lm-lab-controls">
                <button
                  type="button"
                  className="lm-btn lm-btn-outline lm-btn-xs"
                  disabled={labHistory.length <= 1}
                  onClick={handleUndoLab}
                >
                  Undo
                </button>
                <button
                  type="button"
                  className="lm-btn lm-btn-outline lm-btn-xs"
                  disabled={labHistory.length <= 1}
                  onClick={handleResetLab}
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="lm-problem-meta-cols">
              <div>
                <h2 className="lm-small-heading">Learning Objective</h2>
                <p className="lm-body-muted">{LESSON_DATA.learningObjective}</p>
              </div>
              <div>
                <h2 className="lm-small-heading">Five Things You Must Explain</h2>
                <ol className="lm-five-grid lm-five-compact">
                  {LESSON_DATA.problem.requirements.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ol>
              </div>
            </div>

            <div className="lm-notes-block">
              <div className="lm-notes-header">
                <h2 className="lm-small-heading lm-mb-0">Concept Notes: Binary Search Rules</h2>
                <button
                  type="button"
                  className="lm-collapse-btn"
                  aria-expanded={notesExpanded}
                  onClick={() => setNotesExpanded((prev) => !prev)}
                >
                  {notesExpanded ? 'Collapse \u2303' : 'Expand \u2304'}
                </button>
              </div>

              {notesExpanded && (
                <div className="lm-notes-cream-box">
                  <ul className="lm-notes-two-col">
                    {LESSON_DATA.conceptNotes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <div className="lm-card">
            <div className="lm-lab-metrics-bar">
              <div className="lm-lab-metric">
                <span className="lm-metric-label">low</span>
                <span className="lm-mono lm-metric-val">{currentLab.low}</span>
              </div>
              <div className="lm-lab-metric">
                <span className="lm-metric-label">high</span>
                <span className="lm-mono lm-metric-val">{currentLab.high}</span>
              </div>
              <div className="lm-lab-metric">
                <span className="lm-metric-label">Condition</span>
                <span className="lm-mono lm-metric-val">{conditionText}</span>
              </div>
              <div className="lm-lab-metric">
                <span className="lm-metric-label">Inspected Elements</span>
                <span className="lm-mono lm-metric-val">
                  {currentLab.inspectedIndices.length}
                </span>
              </div>
            </div>

            <div className="lm-lab-stage">
              <div className="lm-lab-stage-top">
                <span className="lm-lab-formula">
                  {nextMid !== null
                    ? `Click mid = floor((${currentLab.low} + ${currentLab.high}) / 2) to inspect the next element`
                    : currentLab.foundIndex !== null
                    ? `Target ${target} found at index ${currentLab.foundIndex}!`
                    : 'Search range exhausted (low > high).'}
                </span>

                <button
                  type="button"
                  className="lm-btn lm-btn-white-outline lm-btn-sm"
                  disabled={nextMid === null}
                  onClick={handleInspectMid}
                >
                  {nextMid !== null ? `Inspect mid (index ${nextMid})` : 'Trace Complete'}
                </button>
              </div>

              <div className="lm-lab-tiles" aria-label="Interactive Binary Search array">
                {arr.map((val, idx) => {
                  const isOutside = idx < currentLab.low || idx > currentLab.high;
                  const isFound = currentLab.foundIndex === idx;
                  const isNextMid = nextMid === idx;
                  const wasInspected = currentLab.inspectedIndices.includes(idx);

                  const pointers = [];
                  if (idx === currentLab.low) pointers.push('low');
                  if (idx === nextMid) pointers.push('mid');
                  if (idx === currentLab.high) pointers.push('high');

                  return (
                    <div key={`${val}-${idx}`} className="lm-lab-tile-col">
                      <span className="lm-mono lm-tile-idx">{idx}</span>
                      <button
                        type="button"
                        className={`lm-lab-tile ${isOutside ? 'is-dimmed' : ''} ${
                          isNextMid ? 'is-next-mid' : ''
                        } ${wasInspected ? 'is-inspected' : ''} ${isFound ? 'is-found' : ''}`}
                        disabled={!isNextMid}
                        onClick={handleInspectMid}
                        aria-label={`Index ${idx}, value ${val}${isNextMid ? ', inspect mid' : ''}`}
                      >
                        {val}
                      </button>
                      <span className="lm-mono lm-tile-ptr">{pointers.join('/')}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lm-lab-explanation">{currentLab.explanation}</div>

            <div className="lm-lab-footer">
              <span className="lm-body-muted-sm">
                Use the tutor panel to explain your steps in your own words.
              </span>
              <button
                type="button"
                className="lm-btn lm-btn-primary lm-btn-sm"
                disabled={session.sessionComplete || isSubmitting}
                onClick={handleCheckStepsWithTutor}
              >
                Check My Steps With Tutor
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <aside className="lm-workspace-right">
          <div className="lm-card lm-tutor-card">
            <div className="lm-tutor-header">
              <h2 className="lm-tutor-title">LearnMate Tutor</h2>
              <p className="lm-tutor-subtitle">
                Teach, Don&apos;t Tell &middot; Independent thinking first
              </p>

              <div className="lm-tutor-top-actions">
                <button
                  type="button"
                  className="lm-btn lm-btn-cream lm-btn-sm"
                  disabled={isSubmitting || session.sessionComplete}
                  onClick={onShowSolution}
                >
                  Show Solution
                </button>
                <button
                  type="button"
                  className="lm-btn lm-btn-outline lm-btn-sm"
                  disabled={isSubmitting}
                  onClick={handleNewRunClick}
                >
                  Start New Run
                </button>
              </div>

              <div className="lm-mono lm-counters-line">
                <span data-testid="turn-counter">Turns: {session.turnCount}/3</span>
                <span aria-hidden="true">&middot;</span>
                <span data-testid="hint-counter">Hints: {session.hintCount}/2</span>
                <span aria-hidden="true">&middot;</span>
                <span>Clarification: {session.clarificationUsed ? '1/1' : '0/1'}</span>
              </div>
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
                    className={`lm-chat-row ${isStudent ? 'is-student' : 'is-tutor'}`}
                  >
                    <div className="lm-chat-meta">
                      <span>{isStudent ? 'You' : 'LearnMate'}</span>
                      <span>&middot;</span>
                      <span>{msg.turn > 0 ? `Turn ${msg.turn}` : 'Ready'}</span>
                      {hintLabel && <span className="lm-chat-badge is-sage">{hintLabel}</span>}
                      {isRedirect && <span className="lm-chat-badge is-warn">Redirect</span>}
                      {msg.source === 'fallback' && (
                        <span className="lm-chat-badge is-fallback">Rule-Based Fallback</span>
                      )}
                    </div>
                    <div className={`lm-chat-bubble ${isStudent ? 'is-student' : 'is-tutor'}`}>
                      {msg.content}
                    </div>
                  </div>
                );
              })}

              {isSubmitting && (
                <div className="lm-chat-row is-tutor">
                  <div className="lm-chat-meta">
                    <span>LearnMate</span>
                    <span>&middot;</span>
                    <span>Evaluating</span>
                  </div>
                  <div className="lm-chat-bubble is-tutor lm-is-loading">
                    Evaluating your Binary Search reasoning...
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {session.showSolution && session.referenceSolution && (
              <div className="lm-mt-sm">
                <ReferenceSolutionTable solution={session.referenceSolution} />
              </div>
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

            {!session.sessionComplete && (
              <div className="lm-chips-row" aria-label="Suggested response starters">
                {SUGGESTED_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className="lm-chip"
                    disabled={isSubmitting}
                    onClick={() => {
                      onDraftChange(chip);
                      inputRef.current?.focus();
                    }}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}

            <form className="lm-chat-form" onSubmit={handleFormSubmit}>
              <textarea
                ref={inputRef}
                id="student-answer-input"
                className="lm-chat-input"
                rows={2}
                value={draftAnswer}
                onChange={(e) => onDraftChange(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isSubmitting || session.sessionComplete}
                aria-label="Your Binary Search explanation"
                placeholder={
                  session.sessionComplete
                    ? 'Session complete. Review summary or start a new run.'
                    : 'Explain your Binary Search reasoning (max 3 turns)...'
                }
              />
              <button
                type="submit"
                className="lm-send-btn"
                disabled={isSubmitting || session.sessionComplete}
                aria-label="Submit explanation"
                title="Submit explanation"
              >
                {isSubmitting ? (
                  '...'
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    width="18"
                    height="18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <line x1="22" y1="2" x2="11" y2="13" />
                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                )}
              </button>
            </form>
          </div>
        </aside>
      </div>
    </section>
  );
}
