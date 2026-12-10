# spec.md: WHAT we are building

## Goal
Provide a simple, reliable, single-day queue management web page for small clinic reception desks so staff can issue sequential patient tokens, call the next waiting patient, cancel tokens, and track queue status without desk crowding or turn disputes.

## Features
- Book a new patient token with required name and 11-digit phone number
- Cancel a `waiting` token
- Call the next waiting patient (`callNext`) and display a prominent **Now Serving** banner
- Show all tokens with their status (`waiting`, `called`, or `cancelled`), queue counts (`waiting`, `called`, `cancelled`, and daily capacity `used / 20`), and status filters (`All`, `Waiting`, `Called`, `Cancelled`)
- Persist clinic state across page refreshes using `localStorage`, plus a manual **Start New Day** reset button (with confirmation) for desk staff

## Rules
- R1: A booking requires a non-empty patient `name` and a `phone` number (digits only, with spaces and dashes `-` allowed as formatting). Tokens start at `1` and increment by `1`.
  - UI validation (`ui.js` / `index.html`) enforces that the phone number contains **exactly 11 digits** (after stripping spaces and dashes) so real-world desk entries are validated cleanly while keeping starter unit tests `T1`–`T8` in `tests.js` (which pass `"0300-1"`) passing.
- R2: One normalized phone number (spaces and dashes stripped, e.g. `"0300 1234567"`, `"0300-1234567"`, and `"03001234567"` are treated as identical) cannot have two `waiting` tokens at the same time. After a patient's token is `called` or `cancelled`, that phone number may book again.
- R3: The daily limit is `20` patients by default (configurable via `createClinic({ limit })`). `cancelled` tokens do not count toward the limit; `waiting` and `called` tokens do count.
- R4: Only a `waiting` token can be `cancelled`. A cancelled token number is never reused.
- R5: "Call next" picks the lowest-numbered `waiting` token and changes its status to `called`.
- R6: If an action is refused (invalid input, duplicate waiting phone, daily limit reached, invalid cancel, or nobody waiting), state does not change and a clear error message is returned/displayed.
- R7: Queue data persists across browser page refreshes via `localStorage`.

## Edge cases
- Missing/whitespace-only `name`, non-string `name`/`phone`, or `phone` containing letters/symbols other than digits, spaces, and `-` -> refused with `{ ok: false, error: "..." }`; no state change.
- UI booking with fewer or more than 11 digits (after stripping spaces/dashes) -> refused in the UI with a clear message; form fields stay filled so staff can correct the typo.
- Same phone typed differently (`"0300-1234567"` vs `"0300 1234567"` vs `"03001234567"`) while already `waiting` -> refused as duplicate waiting token.
- Cancelling a non-existent, non-integer, `called`, or already `cancelled` token -> refused with a clear error message.
- Calling next when queue is empty or all tokens are `called`/`cancelled` -> refused with `"No patients are waiting."`.
- Reloading saved `tokens` via `createClinic({ tokens })` when the highest token was `cancelled` -> next booked token is `maxToken + 1`, never reusing cancelled numbers.
- Corrupted or unreadable `localStorage` data -> falls back safely to an empty clinic instead of crashing the page.
- `limit: 0` -> refuses all bookings as limit reached.

## Not included
- User login / authentication or multi-desk sync
- SMS / WhatsApp notifications
- Automatic midnight / new-day reset (only manual reset with confirmation is provided)
- Backend server or database (browser `localStorage` only)

## Change log
- Version 1: Initial complete specification from `client-brief.md`, `AGENTS.md`, and user validation requirements.
