# spec.md: WHAT we are building

## Goal
Provide a simple, reliable, single-day queue management web page for small clinic reception desks so staff can issue sequential patient tokens, call the next waiting patient, cancel tokens, and track queue status without desk crowding or turn disputes.

## Features
- Book a new patient token with required patient name and 11-digit phone number
- Cancel a `waiting` token (with confirmation in the UI to prevent accidental clicks)
- Call the next waiting patient (`callNext`) and display a prominent **Now Serving** banner
- Show all tokens with their status (`waiting`, `called`, or `cancelled`), queue counts (`waiting`, `called`, `cancelled`, and daily capacity `used / 20`), and status filters (`All`, `Waiting`, `Called`, `Cancelled`)
- Persist clinic state across page refreshes and synchronize multiple open reception tabs via `localStorage`, plus a manual **Start New Day** reset button (with confirmation)

## Rules
- R1: A booking requires a non-empty patient `name` and a `phone` number (digits only, with spaces and dashes `-` allowed as formatting). Tokens start at `1` and increment by `1`.
  - In `logic.js`: `name` must be a non-empty trimmed string and cannot consist only of digits/punctuation (e.g. `"1234"` is refused); `phone` must contain only digits, spaces, and `-` with at least 1 digit (preserving compatibility with starter tests `T1`–`T8` in `tests.js`, which pass `"0300-1"`).
  - In `ui.js` / `index.html`: desk booking validation additionally requires `name` to be at least 2 characters with at least one letter, and `phone` to contain **exactly 11 digits** after stripping spaces and dashes (allowing both mobile and 11-digit landline numbers).
- R2: One normalized phone number (spaces and dashes stripped, e.g. `"0300 1234567"`, `"0300-1234567"`, and `"03001234567"` are treated as identical) cannot have two `waiting` tokens at the same time. After a patient's token is `called` or `cancelled`, that phone number may book again.
- R3: The daily limit is `20` patients by default (configurable via `createClinic({ limit })`). `cancelled` tokens do not count toward the limit; `waiting` and `called` tokens do count.
- R4: Only a `waiting` token can be `cancelled`. A cancelled token number is never reused.
- R5: "Call next" picks the lowest-numbered `waiting` token and changes its status to `called`.
- R6: If an action is refused (invalid input, duplicate waiting phone, daily limit reached, invalid cancel, or nobody waiting), state does not change and a clear error message is returned/displayed (`aria-live="polite"` in UI).
- R7: Queue data persists across browser page refreshes via `localStorage` and stays in sync across multiple open tabs on the same browser via the `storage` event.

## Edge cases
- Missing/whitespace-only `name`, digits-only `name` (e.g. `"1234"`), non-string `name`/`phone`, or `phone` containing letters/symbols other than digits, spaces, and `-` -> refused with `{ ok: false, error: "..." }`; no state change.
- UI booking with `< 2` character name, digits-only name, or fewer/more than 11 digits (after stripping spaces/dashes) -> refused in the UI with a clear error message; inputs remain filled so staff can fix typos easily.
- Same phone typed differently (`"0300-1234567"` vs `"0300 1234567"` vs `"03001234567"`) while already `waiting` -> refused as duplicate waiting token.
- Re-booking with the same phone after the previous token was `called` or `cancelled` -> accepted with a new higher token number.
- Cancelling a non-existent, non-integer, `called`, or already `cancelled` token -> refused with a clear error message.
- Calling next when queue is empty or all tokens are `called`/`cancelled` -> refused with `"No patients are waiting."`.
- Reloading saved `tokens` via `createClinic({ tokens })` when the highest token was `cancelled` -> next booked token is `maxToken + 1`, never reusing cancelled numbers.
- Corrupted or unreadable `localStorage` data -> ignored safely, falling back to an empty clinic instead of crashing the page.
- `limit: 0` -> refuses all bookings as daily limit reached.
- Caller mutating objects passed to `createClinic({ tokens })` or returned by `getTokens()` -> cannot corrupt internal clinic state.

## Not included
- User login / authentication or multi-device cloud sync
- SMS / WhatsApp notifications
- Automatic midnight / new-day reset (only manual reset with confirmation is provided)
- Backend server or database (browser `localStorage` only)

## Change log
- Version 1: Initial complete specification from `client-brief.md`, `AGENTS.md`, and user validation requirements.
- Version 2: Added production-ready validation details (digits-only name rejection, 2+ char letter check and 11-digit mobile/landline rule in UI), confirmation prompts, accessibility (`aria-live`), and multi-tab `storage` sync.
- Version 3: Final polish — saved tokens are validated and de-duplicated on restore (with new tests `T15`–`T16`), invalid booking fields use `aria-errormessage`, a no-JavaScript notice was added, and a plain-English `README.md` was written.
- Version 4: Reliability fix — **Start new day** and **Cancel** now use an accessible in-page confirmation dialog instead of `window.confirm`, so they work when browser dialogs are blocked. Confirmation resolves from the clicked button (not the delayed `close` event), so the action still runs in a background tab, and the daily-limit message points staff to **Start new day**.
