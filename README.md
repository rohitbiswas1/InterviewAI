# 🤖 InterviewAI — AI-Powered Interview Preparation Platform

<div align="center">

![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite)
![Gemini](https://img.shields.io/badge/Gemini_API-Google_AI-4285F4?style=for-the-badge&logo=google)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

**Practice mock interviews powered by Google Gemini AI — with resume parsing, session analytics, and real-time feedback.**

</div>

---

## 🌐 Live Demo

🚀 **Try InterviewAI online:**

**[https://interviewai6.vercel.app/dashboard](https://interviewai6.vercel.app/)**

> Experience AI-powered mock interviews, resume analysis, session analytics, and real-time feedback directly in your browser.

---
---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Usage Guide](#-usage-guide)
- [Bug Fixes & Improvements](#-bug-fixes--improvements)
- [Screenshots](#-screenshots)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🌟 Overview

**InterviewAI** is a full-featured, browser-based interview preparation tool that uses the **Google Gemini API** to simulate realistic job interviews. Users can upload their resume (PDF or DOCX), specify the role they're targeting, and receive dynamically generated questions with live AI evaluation of their answers.

Key highlights:
- 🎯 Role-specific question generation via Gemini AI
- 📄 Resume parsing with `pdfjs-dist` (PDF) and `mammoth` (DOCX)
- 🔐 Persistent authentication with password hashing via `localStorage`
- 📊 Interview session analytics and performance history
- ⏱️ Timed interview mode with a stable countdown timer

---

## ✨ Features

| Feature | Description |
|---|---|
| **AI Question Generation** | Gemini generates tailored questions based on role, resume content, and difficulty level |
| **Resume Upload & Parsing** | Supports `.pdf` (via `pdfjs-dist`) and `.docx` (via `mammoth`) with real text extraction |
| **Live AI Feedback** | Each answer is evaluated by Gemini with a score and improvement suggestions |
| **Interview Timer** | Configurable countdown timer per question with stable closure handling |
| **User Authentication** | Persistent account system (register/login) with password hashing stored in `localStorage` |
| **Session Analytics** | Dashboard tracking scores, streaks, improvement over time |
| **Interview History** | Browse and review all past sessions with question-level breakdowns |
| **Dark/Light Mode** | Theme toggle with system preference detection |
| **Fully Responsive** | Mobile-first design, works on all screen sizes |

---

## 🛠 Tech Stack

**Frontend**
- [React 18](https://react.dev/) — UI framework
- [TypeScript](https://www.typescriptlang.org/) — Type safety throughout
- [Vite](https://vitejs.dev/) — Build tool & dev server
- [React Router v6](https://reactrouter.com/) — Client-side routing
- [Tailwind CSS](https://tailwindcss.com/) — Utility-first styling
- [Lucide React](https://lucide.dev/) `^0.383.0` — Icon library

**AI & File Parsing**
- [Google Gemini API](https://aistudio.google.com/) (`gemini-1.5-flash`) — Question generation & answer evaluation
- [pdfjs-dist](https://mozilla.github.io/pdf.js/) — PDF text extraction
- [Mammoth](https://github.com/mwilliamson/mammoth.js) — DOCX to plain text conversion

**State & Storage**
- React Context API — Global app state (`AppContext`)
- `localStorage` — Persistent user registry + session history

---

## 📁 Project Structure

```
InterviewAI/
├── public/                     # Static assets
├── src/
│   ├── components/             # Reusable UI components
│   │   ├── auth/               # Login & Register forms
│   │   ├── dashboard/          # Analytics widgets, history cards
│   │   ├── interview/          # Interview session UI
│   │   │   ├── QuestionCard.tsx
│   │   │   ├── AnswerInput.tsx
│   │   │   ├── Timer.tsx
│   │   │   └── FeedbackPanel.tsx
│   │   ├── resume/             # Resume upload & preview
│   │   └── ui/                 # Shared primitives (Button, Modal, etc.)
│   ├── context/
│   │   └── AppContext.tsx       # Global state, auth, analytics refresh
│   ├── hooks/
│   │   ├── useAuth.ts          # Login / register logic
│   │   ├── useInterview.ts     # Session state, timer, submission
│   │   └── useAnalytics.ts     # Performance metrics
│   ├── lib/
│   │   ├── gemini.ts           # Gemini API client (question gen + eval)
│   │   ├── resumeParser.ts     # PDF (pdfjs-dist) + DOCX (mammoth) parsing
│   │   └── storage.ts          # localStorage helpers, user registry
│   ├── pages/
│   │   ├── LandingPage.tsx
│   │   ├── AuthPage.tsx
│   │   ├── DashboardPage.tsx
│   │   ├── InterviewPage.tsx
│   │   └── HistoryPage.tsx
│   ├── types/
│   │   └── index.ts            # Shared TypeScript types & interfaces
│   ├── App.tsx                 # Root component with router
│   ├── main.tsx                # Vite entry point
│   └── index.css               # Global styles / Tailwind base
├── .env.example                # Environment variable template
├── .gitignore
├── index.html                  # Vite HTML entry
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** `>=18.x`
- **npm** `>=9.x`
- A free **Google Gemini API key** — [get one here](https://aistudio.google.com/apikey)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/rohitbiswas1/InterviewAI.git
cd InterviewAI

# 2. Install dependencies
npm install

# 3. Set up your environment variables
cp .env.example .env
# Open .env and paste your Gemini API key

# 4. Start the development server
npm run dev
```

The app will be running at **http://localhost:5173**

### Build for Production

```bash
npm run build        # Compiles & bundles to /dist
npm run preview      # Preview the production build locally
```

---

## 🔑 Environment Variables

Create a `.env` file at the project root (copy from `.env.example`):

```env
VITE_GEMINI_API_KEY=your_gemini_api_key_here
```

> ⚠️ **Never commit your `.env` file.** It is already listed in `.gitignore`.  
> The `VITE_` prefix is required for Vite to expose the variable to the browser bundle.

---

## 📖 Usage Guide

### 1. Register / Login
Create an account — your credentials are stored securely (hashed) in `localStorage`. You can log back in from any session on the same browser.

### 2. Upload Your Resume *(optional)*
Upload a `.pdf` or `.docx` resume. The parser extracts real text content (not binary garbage), which Gemini uses to tailor questions to your actual experience.

### 3. Configure Your Interview
- Select the **job role** you're targeting (e.g., Frontend Developer, ML Engineer)
- Choose the **difficulty level** (Beginner / Intermediate / Expert)
- Set the **number of questions** and **time per question**

### 4. Start the Interview
Answer each AI-generated question within the time limit. Hit **Submit Answer** to get:
- ✅ A relevance & quality score
- 💡 Detailed feedback and model answer hints
- 📈 Contribution to your session analytics

### 5. Review Your History
Visit the **History** page to replay any past session, drill into per-question scores, and track your improvement over time on the **Dashboard**.

---

## 🐛 Bug Fixes & Improvements

The following issues were identified and resolved from the original codebase:

| # | Issue | Fix Applied |
|---|---|---|
| 1 | **Hardcoded Gemini API key** in source code | Removed — key now loaded via `VITE_GEMINI_API_KEY` env var |
| 2 | **`file.text()` on binary PDF/DOCX** (returned garbage bytes) | Switched to `pdfjs-dist` for PDFs and `mammoth` for DOCX files |
| 3 | **Fake auth creating a new account on every login** | Persistent user registry in `localStorage` with password hashing |
| 4 | **`useEffect` infinite loop** in `AppContext` | Stabilised `refreshAnalyticsInternal` using a `userRef` pattern |
| 5 | **Stale closure in interview timer** | Used `handleSubmitRef` pattern so timer always calls the latest state |
| 6 | **`lucide-react: ^1.16.0`** (non-existent version) | Corrected to `^0.383.0` |

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

```bash
# Fork the repo, then:
git checkout -b feature/your-feature-name
git commit -m "feat: add your feature"
git push origin feature/your-feature-name
# Open a Pull Request on GitHub
```

Please follow the existing code style (TypeScript strict mode, functional components, named exports).

---

## 👤 Author

**Rohit Biswas**  
B.Tech CSE (AI & ML) — Brainware University, Kolkata  
[GitHub](https://github.com/rohitbiswas1) · [LinkedIn](https://linkedin.com/in/rohitbiswas1)

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.

---

<div align="center">
  <sub>Built with ❤️ and powered by Google Gemini AI</sub>
</div>
