# LearnMate — The AI Learning Companion

**Tagline:** *Teach, Don't Tell.*

LearnMate is an AI-powered Binary Search tutor built for the Prompt War competition. Instead of immediately revealing answers, LearnMate evaluates student reasoning, detects misconceptions, asks at most one neutral clarifying question, provides up to two progressive hints, and concludes with a clear Understanding Summary.

## Architecture

```text
React + Vite Frontend  ──(Fetch /api)──▶  Express Backend  ──(Fetch)──▶  Gemini API
```

- **Frontend (`client/`):** React + Vite, JavaScript, CSS using the LearnMate cream, sage green, and dark plum design system. Session state is managed in React state (`turnCount`, `hintCount`, `clarificationUsed`, `conversationHistory`, `sessionComplete`, `understandingLabel`, `misconception`).
- **Backend (`server/`):** Express server hosting the dedicated tutor system prompt, Concept Card ground truth, Gemini API client (`x-goog-api-key`), strict server-side rule enforcement, prompt injection / empty / off-topic guardrails, and a clearly labelled rule-based fallback evaluator.
- **Security:** `GEMINI_API_KEY` is stored strictly in `server/.env` and never exposed to the frontend.

## Setup Instructions

1. **Install dependencies** from the project root:
   ```bash
   npm install
   ```

2. **Configure the backend environment**:
   Copy `server/.env.example` to `server/.env` (or edit `server/.env`) and add your Google Gemini API key:
   ```env
   PORT=3001
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```

3. **Run the development servers** (starts both Express on `http://localhost:3001` and Vite on `http://localhost:5173`):
   ```bash
   npm run dev
   ```
   Open [http://localhost:5173](http://localhost:5173) in your browser.

4. **Run automated tests**:
   ```bash
   npm test
   ```

5. **Build the frontend for production**:
   ```bash
   npm run build
   ```

## Deploying on Vercel (Two Separate Projects)

Deploy `client/` and `server/` as two separate Vercel projects from this single GitHub repository:

### 1. Backend Project (`server/`)
- **Root Directory:** `server`
- **Framework Preset:** `Express`
- **Entrypoint:** `server/index.js` (exports the Express `app` as `default` for Vercel serverless functions)
- **Environment Variables:**
  - `GEMINI_API_KEY` — Your Google Gemini API key
  - `GEMINI_MODEL` — `gemini-3.5-flash-lite` (optional; defaults to `gemini-3.5-flash-lite`)
  - `FRONTEND_URL` — Your deployed frontend URL (e.g. `https://your-frontend.vercel.app`) for CORS

### 2. Frontend Project (`client/`)
- **Root Directory:** `client`
- **Framework Preset:** `Vite`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables:**
  - `VITE_API_BASE_URL` — Your deployed backend URL (e.g. `https://your-backend.vercel.app`, no trailing slash)

## Competition Rules Enforced

- **Turn limit:** Maximum 3 learner turns (every submission consumes a turn, including empty, off-topic, and prompt-injection attempts).
- **Hint limit:** Maximum 2 progressive hints (`Hint 1`, then `Hint 2`).
- **Clarification limit:** At most 1 neutral clarifying question (Turn 1 only). If clarification is used on Turn 1, Turn 2 may only give `Hint 1`.
- **Show Solution:** Immediately reveals the worked Reference Solution table, counts as the current turn, and ends the session with `Getting Started`.
- **Understanding Labels:**
  - `Demonstrated Understanding` — Correct without hints.
  - `Developing` — Correct after hints.
  - `Getting Started` — Required the worked solution.
- **Error Handling:** If Gemini fails (missing key, rate limit, network failure, invalid JSON), session state and draft input are preserved so the learner can retry with Gemini or explicitly switch to the clearly labelled **Rule-Based Fallback**.
