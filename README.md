# BUS210 Final Exam Review

The homepage contains the study notebook, followed by links to TVM, Bonds, Equity, and WACC practice. Run a local static server from the repository root to preview the complete site:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000/`. The practice page is maintained in `practice.html` and loads the existing questions from `application-questions.js`.

## Edit the study notes

Update `study-notes.md`. The eleven numbered sections are grouped into four topics on the homepage. Keep the numbered section headings and the final-answer, callout, and diagram markup in place when editing their content.

With Node.js 20 or newer, run these commands from the repository root:

```sh
npm ci
npm run build
npm run check
```

The build regenerates `index.html` from the Markdown and reads the current question counts from the practice bank. GitHub Pages serves the checked-in static files.
