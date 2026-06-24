# AI Interview Assistant

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure your API key**
   ```bash
   cp .env.example .env
   # Edit .env and add your Gemini API key
   ```
   Get a free key at: https://aistudio.google.com/apikey

3. **Run the app**
   ```bash
   npm run dev
   ```

## Fixes Applied

| # | Issue | Fix |
|---|-------|-----|
| 1 | Hardcoded Gemini API key in source | Removed — key now required via `VITE_GEMINI_API_KEY` env var |
| 2 | `file.text()` on binary PDF/DOCX (returns garbage) | Uses `pdfjs-dist` for PDF, `mammoth` for DOCX |
| 3 | Fake auth creates new account on every login | Persistent user registry in localStorage with password hashing |
| 4 | `useEffect` infinite loop in AppContext | Stable `refreshAnalyticsInternal` via `userRef` pattern |
| 5 | Stale closure in interview timer | `handleSubmitRef` pattern ensures timer uses latest state |
| 6 | `lucide-react: ^1.16.0` (invalid version) | Fixed to `^0.383.0` |
