# Introduction to AI — Practice Quiz

Interactive quiz built from the *Introduction to AI* question bank (Lectures 1–5):
**144 multiple-choice** and **56 true/false** questions.

## Features
- Instant feedback after each answer: correct or not, plus the right answer and a short explanation when you miss.
- Final score with a per-round breakdown and a review list of missed questions.
- **Retry missed questions only**, round after round, until none are left.
- **Retake the whole quiz** from the start at any time.
- Filter by question type and by lecture; optional shuffle.
- Keyboard shortcuts (A–D / 1–4, T / F, Enter) and light/dark mode.

## Run locally
Open `index.html` in a browser. No build step, no dependencies.

## Publish on GitHub Pages
1. Push this folder to a GitHub repository.
2. Repository **Settings → Pages**.
3. Under *Build and deployment*, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
4. The site appears at `https://<username>.github.io/<repository>/` after a minute or two.

## Project structure
```
index.html          page markup (setup, quiz and result screens)
css/style.css       design tokens and styles
data/questions.js   the question bank (one question per line)
js/quiz.js          quiz engine: session, rounds, scoring (no DOM)
js/ui.js            rendering helpers
js/main.js          setup screen, events, keyboard shortcuts
```

## Adding or editing questions
Edit `data/questions.js`. Each question is one line:
```js
{"id":"mcq-145","type":"mcq","lecture":"L2","q":"Question text?","options":{"A":"...","B":"...","C":"...","D":"..."},"answer":"B","explanation":"Why B is right."}
{"id":"tf-57","type":"tf","lecture":"L3","q":"Statement.","answer":true,"explanation":"Why."}
```
`id` must be unique. `lecture` is one of `L1`–`L5` (listed at the top of the file).
