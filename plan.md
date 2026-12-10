# plan.md: HOW we will build it

## Files
- `logic.js`: Pure business rules only (`createClinic`). Holds no DOM or `localStorage` references. Loaded via normal `<script src="logic.js"></script>`.
- `ui.js`: Browser UI controller and persistence layer. Initializes `createClinic` from `localStorage`, validates UI form inputs (including 11-digit phone check), wires button/form/filter events, updates DOM safely with `textContent`, and saves state to `localStorage` on accepted mutations.
- `index.html`: Reception desk page markup and embedded/linked CSS styling. Loads `logic.js` and `ui.js` via normal `<script>` tags (no `type="module"`).
- `tests.js`: Keeps provided tests `T1`–`T8` unchanged; adds `T9+` at the bottom to test edge cases (formatting equivalence, invalid inputs, cancel rules, reload continuity, limit `0`).
- `test-tool.js` & `tests.html`: Unchanged test runner.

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
- **Normalized phone key** (internal helper in `logic.js` & `ui.js`):
  `phone.replace(/[\s-]/g, "")` — used for R2 duplicate-waiting checks and 11-digit UI validation.
- **`localStorage` entry**:
  - Key: `"clinic_tokens_v1"`
  - Value: JSON string `{ "tokens": [ ... ] }` (parsed inside `try/catch`; invalid data resets cleanly).

## Functions
In `logic.js` (`createClinic({ limit, tokens } = {})`):
- `normalizePhone(phone)`: strips spaces and dashes; validates allowed characters (`digits`, spaces, `-`) and at least 1 digit.
- `book({ name, phone } = {})` *(R1, R2, R3, R6)*: validates non-empty trimmed `name` and valid `phone`; checks no `waiting` token has the same normalized phone; checks active count (`status !== "cancelled"`) `< limit`; appends `{ token: nextToken++, name, phone, status: "waiting" }` and returns `{ ok: true, token }`.
- `cancel(token)` *(R4, R6)*: validates integer `token`, finds matching token, verifies `status === "waiting"`, sets `status = "cancelled"`, returns `{ ok: true }`.
- `callNext()` *(R5, R6)*: finds lowest `token` with `status === "waiting"`; if none, returns `{ ok: false, error: "No patients are waiting." }`; otherwise sets `status = "called"` and returns `{ ok: true, token }`.
- `getTokens()`: returns a cloned array of all token objects sorted by `token` ascending.

In `ui.js`:
- `loadSavedTokens()` / `saveTokens(tokens)` *(R7)*: reads/writes `"clinic_tokens_v1"` in `localStorage`.
- `validateUiBooking(name, phone)` *(R1)*: checks trimmed `name` is non-empty and normalized `phone` matches `/^\d{11}$/`.
- `render()` *(R6, features)*: updates Now Serving banner, daily capacity (`used / 20`) and status counts, feedback alert message, and filtered token list with per-row Cancel buttons on `waiting` items.
- Event handlers: `handleBookSubmit`, `handleCallNext`, `handleCancelClick`, `handleFilterChange`, `handleResetDay`.

## How we will test
1. Open `tests.html` in a browser (and run `tests.js` checks) to verify all starter tests `T1`–`T8` pass untouched, plus new unit tests `T9+` for edge cases.
2. Manually test `index.html` in a browser for every real-world flow: valid 11-digit booking, formatted phone duplicate refusal, invalid phone/empty name refusal, cancel confirmation, call next order, daily limit `20` reached (and freed by cancel without reusing number), `localStorage` persistence after reload, and manual Start New Day reset.
