# AGENTS.md: rules for AI in this project

## How we work
- Read spec.md, plan.md and tasks.md before any work.
- Do not write app code until these three files are filled in.
- Do one task at a time. Stop after each task so I can check it.
- If a rule is missing or unclear, ask me. Do not guess.
- When a rule changes, update spec.md, plan.md and tasks.md before the code.

## Tech rules
- Use only HTML, CSS and JavaScript. Do not install anything. No build step.
- index.html: the page. Create ui.js for the buttons and for saving data with localStorage.
- logic.js: the rules only. It must not touch the page or localStorage.
- Load the files with normal script tags, not type="module".
- Do not change test-tool.js, tests.html or the given tests T1 to T8 in tests.js.

## Function names in logic.js (the tests use these names)
- `createClinic({ limit, tokens })` returns an object with the functions below. Both are optional. The normal limit is 20. `tokens` is saved data.
- `book({ name, phone })` returns `{ ok: true, token: 1 }`
- `cancel(token)` returns `{ ok: true }`
- `callNext()` returns `{ ok: true, token: 1 }`
- `getTokens()` returns a list like `[{ token: 1, name, phone, status: "waiting" }]`
- Status is "waiting", "called" or "cancelled"
- When something is refused, return `{ ok: false, error: "clear message" }`

## My rules (add 3 to 5 of your own)
- Before starting any task, state the task from tasks.md and the files you will edit; never skip ahead or modify unrelated files.
- Keep `logic.js` pure and defensive: validate all inputs, never mutate caller data or throw uncaught errors, and never touch the DOM or `localStorage`.
- After every logic change, verify all tests (`T1`–`T8` plus new tests added below `T8`) pass without altering `T1`–`T8`, `test-tool.js`, or `tests.html`.
- Keep the UI safe and synchronized: render user text safely (`textContent`, never raw `innerHTML`), save to `localStorage` only after accepted actions, and leave state untouched on refused actions.
- Write clean, readable vanilla code with small single-purpose functions and clear user-facing error messages; avoid unnecessary complexity or extra libraries.
