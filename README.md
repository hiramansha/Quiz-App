# Quizora

![React](https://img.shields.io/badge/React-19-20232A?style=flat&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat&logo=tailwind-css&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?style=flat&logo=vercel&logoColor=white)

An interactive quiz web application built with **React**, **TanStack Start**, and **TypeScript**. Quizora combines timed subject quizzes, AI-assisted custom topic generation, survival gameplay, and visual performance tracking in a responsive interface.

**Live App:** [quiz-app-hira.vercel.app](https://quiz-app-hira.vercel.app)

---

## Core Features

- **Subject Quizzes & Difficulty Modes:** 80+ curated questions across 8 subjects (General Knowledge, Science, Mathematics, Computer & IT, English, History, Islamic Studies, and Sports) with Easy, Medium, and Hard timers.
- **Custom Topic Generator:** Generate 8-question quizzes on any user-entered topic and difficulty level using live trivia data with optional Google Gemini API integration.
- **Sudden Death Mode:** Endless cross-subject survival mode with a 12-second timer per question where a single incorrect answer ends the run.
- **Daily Challenge:** Daily 5-question mixed challenge awarding +100 bonus XP upon completion.
- **Progression & Leaderboard:** XP tracking, daily streaks, rank tiers (*Rookie*, *Scholar*, *Quiz Master*, *Grandmaster*), 6 unlockable achievements, and customizable player profiles.
- **Performance Analytics:** Subject-wise accuracy bar charts built with **Recharts**, weakest-subject focus recommendations, and a mistake-only review mode.
- **In-Quiz Utilities:** 50:50 lifeline, question bookmarking vault, keyboard navigation (`A–D` / `1–4` and `Enter`), and synthesized Web Audio feedback.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | React 19, TanStack Start, TanStack Router |
| **Language** | TypeScript |
| **Styling & Icons** | Tailwind CSS, Lucide React |
| **Data Visualization** | Recharts |
| **Deployment** | Vercel |

---

## Local Setup

```bash
# Clone the repository
git clone [https://github.com/hiramansha/Quiz-App.git](https://github.com/hiramansha/Quiz-App.git)
cd Quiz-App

# Install dependencies
npm install

# Start the development server
npm run dev
