import { useRef, useState } from 'react';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import LearningDashboard from './components/LearningDashboard.jsx';
import TutoringWorkspace from './components/TutoringWorkspace.jsx';
import UnderstandingSummary from './components/UnderstandingSummary.jsx';
import { createInitialSessionState } from './constants/learningData.js';
import { apiUrl } from './constants/api.js';

export default function App() {
  const [currentSection, setCurrentSection] = useState('dashboard');
  const [session, setSession] = useState(createInitialSessionState);
  const [draftAnswer, setDraftAnswer] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);
  const submittingLockRef = useRef(false);

  function resetRun(targetSection = 'workspace') {
    if (submittingLockRef.current) return;
    setSession(createInitialSessionState());
    setDraftAnswer('');
    setApiError(null);
    setCurrentSection(targetSection);
  }

  function handleStartLearning() {
    if (session.sessionComplete) {
      resetRun('workspace');
    } else {
      setCurrentSection('workspace');
    }
  }

  async function submitTurn({ allowFallback = false } = {}) {
    if (submittingLockRef.current || session.sessionComplete || session.turnCount >= 3) {
      return;
    }

    submittingLockRef.current = true;
    setIsSubmitting(true);
    setApiError(null);

    try {
      const response = await fetch(apiUrl('/api/tutor/turn'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: draftAnswer,
          allowFallback,
          sessionState: {
            turnCount: session.turnCount,
            hintCount: session.hintCount,
            clarificationUsed: session.clarificationUsed,
            sessionComplete: session.sessionComplete,
            conversationHistory: session.conversationHistory,
          },
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.ok) {
        setApiError({
          message:
            data?.error ||
            `Request failed with status ${response.status}. Please retry or use fallback mode.`,
          fallbackAvailable: data?.fallbackAvailable ?? true,
        });
        return;
      }

      setSession({
        turnCount: data.turnCount,
        hintCount: data.hintCount,
        clarificationUsed: data.clarificationUsed,
        conversationHistory: data.conversationHistory,
        sessionComplete: data.sessionComplete,
        understandingLabel: data.understandingLabel,
        misconception: data.misconception,
        showSolution: data.showSolution,
        referenceSolution: data.referenceSolution,
        summary: data.summary,
      });

      setDraftAnswer('');

      if (data.sessionComplete) {
        setCurrentSection('summary');
      }
    } catch {
      setApiError({
        message: 'Network error communicating with the LearnMate server. Please check the backend and retry.',
        fallbackAvailable: true,
      });
    } finally {
      submittingLockRef.current = false;
      setIsSubmitting(false);
    }
  }

  async function handleShowSolution() {
    if (submittingLockRef.current || session.sessionComplete || session.turnCount >= 3) {
      return;
    }

    submittingLockRef.current = true;
    setIsSubmitting(true);
    setApiError(null);

    try {
      const response = await fetch(apiUrl('/api/tutor/solution'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionState: {
            turnCount: session.turnCount,
            hintCount: session.hintCount,
            clarificationUsed: session.clarificationUsed,
            sessionComplete: session.sessionComplete,
            conversationHistory: session.conversationHistory,
          },
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.ok) {
        setApiError({
          message: data?.error || 'Could not load the reference solution.',
          fallbackAvailable: false,
        });
        return;
      }

      setSession({
        turnCount: data.turnCount,
        hintCount: data.hintCount,
        clarificationUsed: data.clarificationUsed,
        conversationHistory: data.conversationHistory,
        sessionComplete: data.sessionComplete,
        understandingLabel: data.understandingLabel,
        misconception: data.misconception,
        showSolution: data.showSolution,
        referenceSolution: data.referenceSolution,
        summary: data.summary,
      });

      setCurrentSection('summary');
    } catch {
      setApiError({
        message: 'Network error while requesting the reference solution.',
        fallbackAvailable: false,
      });
    } finally {
      submittingLockRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <div className="lm-app">
      <Header
        currentSection={currentSection}
        sessionComplete={session.sessionComplete}
        onNavigate={setCurrentSection}
        onStartLearning={handleStartLearning}
      />

      <main className="lm-main">
        {currentSection === 'dashboard' && (
          <LearningDashboard onStartLearning={handleStartLearning} />
        )}

        {currentSection === 'workspace' && (
          <TutoringWorkspace
            session={session}
            draftAnswer={draftAnswer}
            onDraftChange={setDraftAnswer}
            onSubmitAnswer={() => submitTurn({ allowFallback: false })}
            onRetryWithGemini={() => submitTurn({ allowFallback: false })}
            onUseFallback={() => submitTurn({ allowFallback: true })}
            onShowSolution={handleShowSolution}
            onStartNewRun={() => resetRun('workspace')}
            onViewSummary={() => setCurrentSection('summary')}
            isSubmitting={isSubmitting}
            apiError={apiError}
          />
        )}

        {currentSection === 'summary' && (
          <UnderstandingSummary
            session={session}
            isSubmitting={isSubmitting}
            onStartNewRun={() => resetRun('workspace')}
            onReviewWorkspace={() => setCurrentSection('workspace')}
          />
        )}
      </main>

      <Footer sessionComplete={session.sessionComplete} onNavigate={setCurrentSection} />
    </div>
  );
}
