# tasks.md: small steps in order

Write 5 to 8 tasks. Each one needs its rule numbers and a check.

- [ ] Task 1 (R1, R3, R6): Build `createClinic({ limit, tokens })` initialization, `getTokens()`, and `book({ name, phone })` validation/numbering in `logic.js` (non-empty `name`, digits/spaces/dashes `phone`, daily limit excluding `cancelled`, next token = `max + 1`). Check: `T1`, `T2`, and `T4` pass in `tests.html`.
- [ ] Task 2 (R2, R6): Enforce normalized phone duplicate check in `book()` so spaces/dashes count as the same phone and a phone can re-book only after `called` or `cancelled`. Check: `T3` passes in `tests.html`.
- [ ] Task 3 (R4, R5, R6): Implement `cancel(token)` (only `waiting` tokens; never reuse cancelled numbers) and `callNext()` (lowest `waiting` token or clear error). Check: all 8 starter tests `T1`–`T8` pass in `tests.html`.
- [ ] Task 4 (R1–R7): Add unit tests `T9`–`T14` at the bottom of `tests.js` covering phone normalization (`"0300 1234567"` vs `"0300-1234567"`), invalid inputs, re-booking after `called`/`cancelled`, cancelling `called`/`cancelled`/missing tokens, and restoring saved `tokens`. Check: all tests (`T1`–`T14`) pass in `tests.html`.
- [ ] Task 5 (R1, R5, R6): Build the clinic desk HTML structure and clean responsive CSS in `index.html` (booking form, Now Serving banner, queue summary counters, feedback banner, filter controls, token list, and Start New Day button) loading `logic.js` and `ui.js` via normal `<script>` tags. Check: `index.html` renders cleanly with no console errors.
- [ ] Task 6 (R1–R6): Implement `ui.js` booking (including strict 11-digit phone validation), `callNext`, per-row `cancel` (with confirmation), status filter, and safe `textContent` rendering with clear status/error messages. Check: all UI actions update the DOM accurately and refused actions leave state unchanged.
- [ ] Task 7 (R7): Wire `localStorage` persistence (`loadSavedTokens`, `saveTokens`, corrupted-data fallback) and manual **Start New Day** reset (with confirmation) in `ui.js`. Check: tokens, counts, and Now Serving persist across browser refresh, and Start New Day clears all tokens cleanly.
