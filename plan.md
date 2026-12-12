# plan.md: HOW we will build it

## Files
- `logic.js`: Pure business rules only (`createClinic`). Holds no DOM or `localStorage` references. Loaded via normal `<script src="logic.js"></script>`.
- `ui.js`: Browser UI controller and persistence layer. Initializes `createClinic` from `localStorage`, validates UI form inputs (2+ char letter name, exact 11-digit phone), wires form/button/filter/storage events, updates DOM safely with `textContent`, and saves state to `localStorage` only after accepted actions.
- `index.html`: Reception desk page markup and responsive CSS styling (accessible labels, visible focus states, `aria-live="polite"` status banner, Now Serving card, capacity summary, filters, token list, Start New Day button, and an accessible `<dialog>` used to confirm destructive actions). Loads `logic.js` and `ui.js` via normal `<script>` tags (no `type="module"`).
- `tests.js`: Keeps provided tests `T1`–`T8` unchanged; adds `T9`–`T16` at the bottom to cover phone formatting equivalence, invalid inputs, re-booking after `called`/`cancelled`, invalid cancels, `limit: 0`, saved `tokens` continuity, defensive saved-data cleanup, and caller-mutation safety.
- `test-tool.js` & `tests.html`: Unchanged test runner.
- `README.md`: Short, plain-English guide covering what the app does, how to run it, the queue rules, project files, and tests.

## Data
- **Token object** (stored in `logic.js` and returned by `getTokens()`):
  ```js
  {
    token: 1,                  // positive integer, strictly increasing
    name: "Ali Raza",          // trimmed non-empty string
    phone: "0300-1234567",     // trimmed string (digits, spaces, dashes)
    status: "waiting"          // "waiting" | "called" | "cancelled"
  }
  ```
- **Allowed state transitions**:
  - `waiting` -> `called` (via `callNext()`)
  - `waiting` -> `cancelled` (via `cancel(token)`)
  - `called` and `cancelled` are terminal states (cannot be cancelled; phone number becomes eligible to book a new token).
- **Normalized phone key** (internal helper in `logic.js` & `ui.js`):
  `phone.replace(/[\s-]+/g, "")` — used for R2 duplicate-waiting checks and 11-digit UI validation.
- **`localStorage` entry**:
  - Key: `"clinic_tokens_v1"`
  - Value: JSON string `{ "tokens": [ ... ] }` (parsed inside `try/catch`; invalid or non-array data resets cleanly).

## Functions
In `logic.js` (`createClinic({ limit, tokens } = {})`):
- `parseName(rawName)`: trims string, checks non-empty and contains at least one letter (rejects digits/punctuation-only names like `"1234"`).
- `parsePhone(rawPhone)`: trims string, allows only digits, spaces, and `-`, strips spaces/dashes to produce normalized digits, and verifies at least 1 digit.
- `cloneToken(t)` / `sanitizeSavedTokens(rawTokens)`: validates and deep-copies initial `tokens` without mutating caller objects; sets `nextToken = maxToken + 1` (or `1` if empty).
- `book({ name, phone } = {})` *(R1, R2, R3, R6)*: validates `name` and `phone`, rejects if any `waiting` token shares the normalized phone, rejects if active count (`status !== "cancelled"`) `>= limit`, appends `{ token: nextToken++, name, phone, status: "waiting" }`, returns `{ ok: true, token }`.
- `cancel(token)` *(R4, R6)*: validates integer `token`, locates token, verifies `status === "waiting"`, marks `"cancelled"` without changing `nextToken`, returns `{ ok: true }`.
- `callNext()` *(R5, R6)*: finds lowest `token` with `status === "waiting"`; if none, returns `{ ok: false, error: "No patients are waiting." }`; otherwise marks `"called"` and returns `{ ok: true, token }`.
- `getTokens()`: returns cloned token objects sorted by `token` ascending.

In `ui.js`:
- `loadSavedTokens()` / `saveTokens(tokens)` *(R7)*: safely reads/writes `"clinic_tokens_v1"` in `localStorage`.
- `validateUiBooking(name, phone)` *(R1)*: checks trimmed `name` is `>= 2` chars with at least one letter, and normalized `phone` matches `/^\d{11}$/`.
- `setStatusMessage(text, tone)` *(R6)*: updates the accessible feedback banner with an `"info"`, `"success"`, or `"error"` tone.
- `render()` *(R6, features)*: updates Now Serving banner (most recently called token), daily capacity (`used / 20`), status counts, and filtered token list using `textContent` only (never raw `innerHTML` for user data) with per-row Cancel buttons on `waiting` tokens.
- `askForConfirmation({ title, message, cancelLabel, confirmLabel })`: opens the in-page `<dialog>` and resolves to `true` or `false` from the clicked button (with `cancel`/`close` fallbacks), so destructive actions work even when native browser dialogs are blocked or the `close` event is delayed in a background tab.
- Event handlers: `handleBookSubmit`, `handleCallNext`, `handleTokenListClick` (in-page confirmation), `handleFilterClick`, `handleResetDay` (in-page confirmation), and `handleStorageSync` (`window` `"storage"` listener for multi-tab sync).

## How we will test
1. **Automated unit tests (`tests.html`):** Verify all starter tests `T1`–`T8` pass untouched, plus `T9`–`T16` covering edge cases.
2. **Manual browser verification (`index.html`):**
   - Book valid 11-digit mobile and landline numbers; verify sequential token numbers and Now Serving / capacity updates.
   - Verify invalid inputs (empty name, `"1234"` name, `<11` or `>11` digit phone, letters in phone) show clear errors without losing input values or changing state.
   - Verify duplicate waiting phone with different formatting (`"0300 1234567"` vs `"0300-1234567"`) is refused, and re-booking works after `called` or `cancelled`.
   - Verify `Cancel` confirmation, `Call Next` lowest-waiting order, daily limit `20` enforcement, and `localStorage` persistence on refresh + sync across two open tabs + confirmed **Start New Day** reset.
   - Verify **Start New Day** and **Cancel** still work when `window.confirm` is blocked, and that the daily-limit message tells staff to use **Start New Day**.
