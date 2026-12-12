<div align="center">

# 🏥 Clinic Tokens

**A simple single-day queue for small clinic reception desks.**

Book a token → call the next patient → keep the queue moving.

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)](#)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)](#)
[![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](#)
[![No build step](https://img.shields.io/badge/build-none-2EA44F?style=flat-square)](#)
[![Tests](https://img.shields.io/badge/tests-16%2F16-2EA44F?style=flat-square)](#-tests)

</div>

Live App: https://clinic-token-eta.vercel.app/

> **No installs. No build step. No backend.** Just open the page in a browser.

---

## ✨ What it does

| Feature | What happens |
| --- | --- |
| 🎟️ **Book a token** | Enter a patient name and phone number. The next token number is issued. |
| 📣 **Call next** | The lowest waiting token is marked **Called** and shown in the Now Serving banner. |
| ❌ **Cancel a token** | Cancel a waiting token after a confirmation prompt. |
| 🔎 **Filter the queue** | Show **All**, **Waiting**, **Called**, or **Cancelled** tokens. |
| 📊 **See the totals** | Live counts for waiting, called, cancelled, and daily capacity. |
| 💾 **Keep the data** | The queue survives page refresh and stays in sync across open tabs. |
| 🌅 **Start a new day** | Clear the whole queue with an in-page confirmation and reset the daily limit. |

---

## 🚀 Quick start

**1. Go to the project folder**

```bash
cd "project-2-clinic-tokens"
```

**2. Start a tiny local server**

```bash
python -m http.server 8000
```

On Windows, `py -m http.server 8000` also works.

**3. Open the app**

| Page | Address |
| --- | --- |
| Clinic desk | <http://localhost:8000> |
| Tests | <http://localhost:8000/tests.html> |

Stop the server with `Ctrl + C`.

> You can also double-click `index.html`. A local server is better because it behaves like a real website.

---

## 🖱️ How to use

1. Type the **patient name** — at least 2 characters, including a letter.
2. Type the **phone number** — exactly 11 digits. Spaces and dashes are fine.
3. Click **Book token**.
4. When the doctor is ready, click **Call next**.
5. To remove a waiting patient, click **Cancel** and confirm.
6. Use the filter buttons to focus on one status.
7. If a **Called** or **Cancelled** filter hides the new token, booking switches back to **All** so you can see it.
8. Click **Start new day** only when you want to clear today's queue and reset the daily limit.

> Confirmations appear inside the page, so **Start new day** and **Cancel** keep working even if your browser or preview window blocks pop-up dialogs.

---

## 📋 Queue rules

| Rule | Behaviour |
| --- | --- |
| **Token numbers** | Start at `1` and go up by `1`. Cancelled numbers are never reused. |
| **Phone numbers** | One waiting token per phone. `0300 1234567`, `0300-1234567`, and `03001234567` are the same number. |
| **Re-booking** | A phone can book again after its previous token is called or cancelled. |
| **Daily limit** | `20` patients per day. Waiting and called tokens count; cancelled tokens do not. If the limit is reached, use **Start new day** to reset it. |
| **Cancel** | Only waiting tokens can be cancelled. A confirmation is always shown first. |
| **Call next** | Always picks the lowest-numbered waiting token. |
| **Refused actions** | Nothing changes, and a clear message explains why. |
| **Saving** | Every accepted action is saved in this browser. Refused actions are not saved. |

### Token statuses

| Status | Meaning |
| --- | --- |
| 🟡 `waiting` | In the queue, not called yet. |
| 🟢 `called` | Currently with the doctor. Cannot be cancelled. |
| ⚪ `cancelled` | Removed from the queue. Does not count toward the daily limit. |

---

## 🗂️ Project files

```text
.
├── index.html       The page and its styles
├── logic.js         Pure queue rules (no page, no storage)
├── ui.js            Buttons, rendering, and localStorage
├── tests.html       Test runner page
├── tests.js         Tests T1–T16
├── test-tool.js     Small test helper
├── spec.md          What the app must do
├── plan.md          How the app is built
├── tasks.md         Step-by-step task list
├── AGENTS.md        Project working rules
├── client-brief.md  Original client request
└── README.md        This guide
```

---

## ✅ Tests

Open <http://localhost:8000/tests.html>. You should see:

```text
16 of 16 tests passed
```

The tests cover token numbering, duplicate phone checks, the daily limit, cancelling, calling the next patient, invalid input, re-booking, restoring saved data, and safely dropping bad saved data.

---

## 🔐 Your data

- Everything is stored in **this browser** under `localStorage` key `clinic_tokens_v1`.
- Nothing is sent to a server. There are no accounts and no tracking.
- Data survives a refresh and syncs between tabs in the same browser.
- Corrupted saved data is ignored safely, so the page still loads.
- **Start new day** clears the saved queue.

---

## 🌐 Browser support

Use a current version of **Chrome**, **Edge**, **Firefox**, or **Safari**.

JavaScript must be turned on. The app uses `localStorage` and modern JavaScript features such as Unicode letter matching.

---

## 🚫 Not included

- Login or user accounts
- SMS or WhatsApp notifications
- Automatic midnight reset
- A backend server or database
- Sync between different devices or browsers

---

<div align="center">

**Built with plain HTML, CSS, and JavaScript.**

</div>
