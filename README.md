# Typelytics — Typing Coach & Error Analytics

Typelytics is an interactive typing practice web application built with **HTML, CSS, and Vanilla JavaScript**. Unlike standard typing speed tests that only report a final WPM score, Typelytics diagnoses mistakes in real time, tracks long-term progress, and generates targeted word drills based on your most frequently mistyped keys.

## Features

- **Real-Time Character Feedback:** Highlights every character as correct, incorrect, or active the moment it is typed, with Backspace support and paste-blocking.
- **Custom Timer & Target Speed:** Choose between `30s`, `60s`, `120s`, or `No Timer`, and set a personal **Target WPM Goal** with a live **ON PACE** indicator.
- **Performance Summary:** Reports final speed (WPM), accuracy percentage, longest mistake-free streak, total mistakes, and the most mistyped letters from each attempt.
- **Persistent Analytics Dashboard:** Saves up to 50 past attempts in browser `localStorage` (no backend or login required) to power:
  - **All-Time Weak Keys:** Horizontal frequency bars aggregating your most-missed letters across sessions.
  - **Speed Progress Chart:** Visual bar graph tracking your WPM trend over the last 10 attempts.
  - **Past Attempts Table:** Detailed history log with color-coded accuracy badges and keycap tags for missed keys.
- **Smart "Practice Weak Keys" Mode:** Analyzes your historical error data and generates a custom word drill focused on your top 4 mistyped letters.
- **UX & Reliability:** Auto-pauses the timer when you click away, smooths out initial WPM spikes, auto-extends passages in timed mode, and supports mobile virtual keyboards via a hidden input field.

## Tech Stack

- **HTML5** — Semantic structure and accessible controls
- **CSS3** — Responsive dark UI using CSS Grid, Flexbox, and custom properties
- **Vanilla JavaScript** — Zero-latency DOM updates, state management, and XSS-safe rendering
- **Browser `localStorage`** — Client-side persistence with zero backend dependencies

## Project Structure

```text
typelytics/
├── index.html      # App layout, controls, typing stage, and analytics dashboard
├── style.css       # Dark theme, responsive grids, charts, and keycap badges
├── script.js       # Typing engine, WPM/accuracy formulas, localStorage, and drill generator
└── README.md       # Project documentation
```

## Metrics & Formulas

- **Words Per Minute (WPM):** `(Correct Characters / 5) / Elapsed Time in Minutes`
- **Accuracy (%):** `(Correct Keystrokes / Total Keystrokes) × 100` *(includes mistakes later fixed with Backspace for accurate error analytics)*

## Getting Started

1. Clone the repository:
   ```bash
   git clone [https://github.com/Aradhyaverma06/typelytics.git](https://github.com/Aradhyaverma06/typelytics.git)
   ```
2. Open the project folder and launch `index.html` in any modern browser (or use the **Live Server** extension in VS Code).

## Author

**Aradhya Verma**  
GitHub: [@Aradhyaverma06](https://github.com/Aradhyaverma06)
