// ui.js: browser UI controller for the clinic reception desk.
// Business rules live in logic.js; this file only reads input, calls the clinic,
// and renders results safely with textContent.

(function () {
  "use strict";

  var DAILY_LIMIT = 20;
  var STORAGE_KEY = "clinic_tokens_v1";
  var FILTERS = ["all", "waiting", "called", "cancelled"];
  var STATUS_LABELS = {
    waiting: "Waiting",
    called: "Called",
    cancelled: "Cancelled"
  };
  var EMPTY_TOKEN = "\u2014";

  var clinic = null;
  var activeFilter = "all";
  var elements = null;

  function init() {
    elements = {
      bookingForm: document.getElementById("booking-form"),
      nameInput: document.getElementById("patient-name"),
      phoneInput: document.getElementById("patient-phone"),
      callNextButton: document.getElementById("call-next"),
      resetDayButton: document.getElementById("reset-day"),
      confirmDialog: document.getElementById("confirm-dialog"),
      confirmTitle: document.getElementById("confirm-dialog-title"),
      confirmMessage: document.getElementById("confirm-dialog-message"),
      confirmCancel: document.getElementById("confirm-cancel"),
      confirmAccept: document.getElementById("confirm-accept"),
      tokenList: document.getElementById("token-list"),
      emptyState: document.getElementById("empty-state"),
      emptyTitle: document.querySelector("#empty-state .empty-state__title"),
      emptyText: document.querySelector("#empty-state .empty-state__text"),
      statusMessage: document.getElementById("status-message"),
      nowServingToken: document.getElementById("now-serving-token"),
      nowServingName: document.getElementById("now-serving-name"),
      countWaiting: document.getElementById("count-waiting"),
      countCalled: document.getElementById("count-called"),
      countCancelled: document.getElementById("count-cancelled"),
      capacityUsed: document.getElementById("capacity-used"),
      capacityLimit: document.getElementById("capacity-limit"),
      filterButtons: Array.prototype.slice.call(document.querySelectorAll(".filter"))
    };

    if (!elements.bookingForm || typeof createClinic !== "function") {
      return;
    }

    clinic = createClinic({ limit: DAILY_LIMIT, tokens: loadSavedTokens() });

    elements.capacityLimit.textContent = String(DAILY_LIMIT);
    elements.bookingForm.addEventListener("submit", handleBookSubmit);
    elements.callNextButton.addEventListener("click", handleCallNext);
    elements.resetDayButton.addEventListener("click", handleResetDay);
    elements.tokenList.addEventListener("click", handleTokenListClick);
    window.addEventListener("storage", handleStorageSync);

    elements.filterButtons.forEach(function (button) {
      button.addEventListener("click", handleFilterClick);
    });

    [elements.nameInput, elements.phoneInput].forEach(function (input) {
      input.addEventListener("input", function () {
        setFieldInvalid(input, false);
      });
    });

    render();
  }

  function validateUiBooking(rawName, rawPhone) {
    var name = typeof rawName === "string" ? rawName.trim() : "";
    var phone = typeof rawPhone === "string" ? rawPhone.trim() : "";

    if (!name) {
      return { ok: false, field: "name", error: "Enter the patient's name." };
    }
    if (name.length < 2) {
      return { ok: false, field: "name", error: "Patient name must be at least 2 characters." };
    }
    if (!/\p{L}/u.test(name)) {
      return { ok: false, field: "name", error: "Patient name must include at least one letter." };
    }

    if (!phone) {
      return { ok: false, field: "phone", error: "Enter the patient's phone number." };
    }
    if (!/^[0-9\s-]+$/.test(phone)) {
      return { ok: false, field: "phone", error: "Phone number may contain digits, spaces, and dashes only." };
    }

    var digits = phone.replace(/[\s-]+/g, "");
    if (!/^\d{11}$/.test(digits)) {
      return { ok: false, field: "phone", error: "Phone number must be exactly 11 digits." };
    }

    return { ok: true, name: name, phone: phone };
  }

  function describeBookingError(errorText) {
    var message = errorText || "The booking was refused.";
    if (message === "Daily limit of " + DAILY_LIMIT + " patients reached.") {
      return message + " Use Start new day to reset the queue.";
    }
    return message;
  }

  function handleBookSubmit(event) {
    event.preventDefault();

    var validation = validateUiBooking(elements.nameInput.value, elements.phoneInput.value);
    clearInvalidFields();

    if (!validation.ok) {
      var invalidInput = validation.field === "phone" ? elements.phoneInput : elements.nameInput;
      setFieldInvalid(invalidInput, true);
      invalidInput.focus();
      setStatusMessage(validation.error, "error");
      return;
    }

    var result = clinic.book({ name: validation.name, phone: validation.phone });
    if (!result.ok) {
      setStatusMessage(describeBookingError(result.error), "error");
      return;
    }

    // The new token is waiting, so show it even if a different filter is active.
    if (activeFilter !== "all" && activeFilter !== "waiting") {
      setActiveFilter("all");
    }

    elements.bookingForm.reset();
    clearInvalidFields();
    finishAcceptedAction("Token #" + result.token + " booked for " + validation.name + ".");
    elements.nameInput.focus();
  }

  function handleCallNext() {
    var result = clinic.callNext();
    if (!result.ok) {
      setStatusMessage(result.error || "No patients are waiting.", "error");
      return;
    }

    var called = findToken(clinic.getTokens(), result.token);
    finishAcceptedAction(
      called
        ? "Now serving token #" + called.token + " \u2014 " + called.name + "."
        : "Now serving token #" + result.token + "."
    );
  }

  function handleTokenListClick(event) {
    var target = event.target;
    if (!target || typeof target.closest !== "function") {
      return;
    }

    var button = target.closest("[data-cancel]");
    if (!button) {
      return;
    }

    var tokenNumber = Number(button.dataset.cancel);
    if (!Number.isInteger(tokenNumber) || tokenNumber < 1) {
      setStatusMessage("Invalid token number.", "error");
      return;
    }

    var entry = findToken(clinic.getTokens(), tokenNumber);
    if (!entry) {
      setStatusMessage("Token #" + tokenNumber + " was not found.", "error");
      return;
    }

    askForConfirmation({
      title: "Cancel this token?",
      message: "Cancel token #" + entry.token + " for " + entry.name + "? This cannot be undone.",
      cancelLabel: "Keep token",
      confirmLabel: "Cancel token"
    }).then(function (confirmed) {
      if (!confirmed) {
        return;
      }

      var latest = findToken(clinic.getTokens(), tokenNumber);
      if (!latest) {
        setStatusMessage("Token #" + tokenNumber + " was not found.", "error");
        return;
      }

      var result = clinic.cancel(tokenNumber);
      if (!result.ok) {
        setStatusMessage(result.error || "That token could not be cancelled.", "error");
        return;
      }

      finishAcceptedAction("Token #" + latest.token + " for " + latest.name + " has been cancelled.");
    });
  }

  function handleResetDay() {
    askForConfirmation({
      title: "Start a new day?",
      message: "This will clear all tokens from today, reset the daily limit, and cannot be undone.",
      cancelLabel: "Keep today's queue",
      confirmLabel: "Start new day"
    }).then(function (confirmed) {
      if (!confirmed) {
        return;
      }

      clinic = createClinic({ limit: DAILY_LIMIT });
      setActiveFilter("all");
      elements.bookingForm.reset();
      clearInvalidFields();
      finishAcceptedAction("New day started. All tokens have been cleared.");
      elements.nameInput.focus();
    });
  }

  function askForConfirmation(options) {
    var dialog = elements.confirmDialog;
    if (!dialog || typeof dialog.showModal !== "function") {
      return Promise.resolve(window.confirm(options.message));
    }
    if (dialog.open) {
      return Promise.resolve(false);
    }

    elements.confirmTitle.textContent = options.title;
    elements.confirmMessage.textContent = options.message;
    elements.confirmCancel.textContent = options.cancelLabel || "Cancel";
    elements.confirmAccept.textContent = options.confirmLabel || "Confirm";
    dialog.returnValue = "";

    return new Promise(function (resolve) {
      var settled = false;

      function detach() {
        elements.confirmAccept.removeEventListener("click", handleAccept);
        elements.confirmCancel.removeEventListener("click", handleCancel);
        dialog.removeEventListener("cancel", handleCancelEvent);
        dialog.removeEventListener("close", handleClose);
      }

      function finish(confirmed) {
        if (settled) {
          return;
        }
        settled = true;
        detach();
        resolve(confirmed);
      }

      function closeWith(result) {
        if (dialog.open) {
          dialog.close(result);
        }
      }

      // Resolve from the button click itself instead of waiting for the
      // dialog "close" event, which some browsers delay or skip in background
      // tabs. This keeps Start new day and Cancel working reliably.
      function handleAccept(event) {
        event.preventDefault();
        finish(true);
        closeWith("confirm");
      }

      function handleCancel(event) {
        event.preventDefault();
        finish(false);
        closeWith("cancel");
      }

      function handleCancelEvent() {
        finish(false);
      }

      function handleClose() {
        finish(dialog.returnValue === "confirm");
      }

      elements.confirmAccept.addEventListener("click", handleAccept);
      elements.confirmCancel.addEventListener("click", handleCancel);
      dialog.addEventListener("cancel", handleCancelEvent);
      dialog.addEventListener("close", handleClose);

      try {
        dialog.showModal();
      } catch (error) {
        detach();
        resolve(window.confirm(options.message));
        return;
      }

      elements.confirmCancel.focus();
    });
  }

  function handleStorageSync(event) {
    if (!event || (event.key !== STORAGE_KEY && event.key !== null)) {
      return;
    }

    var storage = getStorage();
    if (event.storageArea && storage && event.storageArea !== storage) {
      return;
    }

    clinic = createClinic({ limit: DAILY_LIMIT, tokens: parseStoredTokens(event.newValue) });
    render();
    setStatusMessage("Queue updated from another tab.", "info");
  }

  function handleFilterClick(event) {
    var button = event.currentTarget;
    var filter = button.dataset.filter;
    if (FILTERS.indexOf(filter) === -1) {
      return;
    }

    setActiveFilter(filter);
    render();
  }

  function setActiveFilter(filter) {
    activeFilter = filter;
    elements.filterButtons.forEach(function (button) {
      button.setAttribute("aria-pressed", button.dataset.filter === filter ? "true" : "false");
    });
  }

  function render() {
    var tokens = clinic.getTokens();
    renderNowServing(tokens);
    renderSummary(tokens);
    renderTokenList(tokens);
  }

  function renderNowServing(tokens) {
    var latestCalled = null;
    tokens.forEach(function (entry) {
      if (entry.status === "called" && (!latestCalled || entry.token > latestCalled.token)) {
        latestCalled = entry;
      }
    });

    if (!latestCalled) {
      elements.nowServingToken.textContent = EMPTY_TOKEN;
      elements.nowServingName.textContent = "No patient has been called yet.";
      return;
    }

    elements.nowServingToken.textContent = String(latestCalled.token);
    elements.nowServingName.textContent = latestCalled.name;
  }

  function renderSummary(tokens) {
    var waiting = 0;
    var called = 0;
    var cancelled = 0;
    var used = 0;

    tokens.forEach(function (entry) {
      if (entry.status === "waiting") {
        waiting += 1;
        used += 1;
      } else if (entry.status === "called") {
        called += 1;
        used += 1;
      } else if (entry.status === "cancelled") {
        cancelled += 1;
      }
    });

    elements.countWaiting.textContent = String(waiting);
    elements.countCalled.textContent = String(called);
    elements.countCancelled.textContent = String(cancelled);
    elements.capacityUsed.textContent = String(used);
  }

  function renderTokenList(tokens) {
    var visible = tokens.filter(function (entry) {
      return activeFilter === "all" || entry.status === activeFilter;
    });

    elements.tokenList.textContent = "";
    visible.forEach(function (entry) {
      elements.tokenList.appendChild(createTokenRow(entry));
    });

    updateEmptyState(tokens.length, visible.length);
  }

  function createTokenRow(entry) {
    var row = document.createElement("li");
    row.className = "token-row";
    row.dataset.token = String(entry.token);

    var number = document.createElement("span");
    number.className = "token-number";
    number.textContent = "#" + entry.token;

    var details = document.createElement("div");
    details.className = "token-details";

    var name = document.createElement("span");
    name.className = "token-name";
    name.textContent = entry.name;

    var phone = document.createElement("span");
    phone.className = "token-phone";
    phone.textContent = entry.phone;

    details.appendChild(name);
    details.appendChild(phone);

    var status = document.createElement("span");
    status.className = "status-pill status-pill--" + entry.status;
    status.textContent = STATUS_LABELS[entry.status] || entry.status;

    row.appendChild(number);
    row.appendChild(details);
    row.appendChild(status);

    if (entry.status === "waiting") {
      var cancelButton = document.createElement("button");
      cancelButton.type = "button";
      cancelButton.className = "button button--ghost button--small";
      cancelButton.dataset.cancel = String(entry.token);
      cancelButton.textContent = "Cancel";
      cancelButton.setAttribute(
        "aria-label",
        "Cancel token #" + entry.token + " for " + entry.name
      );
      row.appendChild(cancelButton);
    }

    return row;
  }

  function updateEmptyState(totalCount, visibleCount) {
    if (visibleCount > 0) {
      elements.emptyState.hidden = true;
      return;
    }

    elements.emptyState.hidden = false;

    if (totalCount === 0) {
      elements.emptyTitle.textContent = "No tokens yet";
      elements.emptyText.textContent = "Book the first patient to start today's queue.";
      return;
    }

    var statusLabel = (STATUS_LABELS[activeFilter] || "matching").toLowerCase();
    elements.emptyTitle.textContent = "No " + statusLabel + " tokens";
    elements.emptyText.textContent = "Try another filter to see the rest of today's queue.";
  }

  function findToken(tokens, tokenNumber) {
    for (var i = 0; i < tokens.length; i++) {
      if (tokens[i].token === tokenNumber) {
        return tokens[i];
      }
    }
    return null;
  }

  function finishAcceptedAction(message) {
    var saved = saveTokens(clinic.getTokens());
    render();

    if (saved) {
      setStatusMessage(message, "success");
      return;
    }

    setStatusMessage(message + " The queue could not be saved in this browser.", "error");
  }

  function getStorage() {
    try {
      return window.localStorage;
    } catch (error) {
      return null;
    }
  }

  function loadSavedTokens() {
    var storage = getStorage();
    if (!storage) {
      return [];
    }

    try {
      return parseStoredTokens(storage.getItem(STORAGE_KEY));
    } catch (error) {
      return [];
    }
  }

  function saveTokens(tokens) {
    var storage = getStorage();
    if (!storage) {
      return false;
    }

    try {
      storage.setItem(STORAGE_KEY, JSON.stringify({ tokens: tokens }));
      return true;
    } catch (error) {
      return false;
    }
  }

  function parseStoredTokens(rawValue) {
    if (typeof rawValue !== "string" || !rawValue) {
      return [];
    }

    try {
      var parsed = JSON.parse(rawValue);
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.tokens)) {
        return [];
      }
      return parsed.tokens;
    } catch (error) {
      return [];
    }
  }

  function setStatusMessage(text, tone) {
    elements.statusMessage.textContent = text || "";
    if (tone) {
      elements.statusMessage.dataset.tone = tone;
    } else {
      elements.statusMessage.removeAttribute("data-tone");
    }
  }

  function setFieldInvalid(input, isInvalid) {
    if (isInvalid) {
      input.setAttribute("aria-invalid", "true");
    } else {
      input.removeAttribute("aria-invalid");
    }
  }

  function clearInvalidFields() {
    setFieldInvalid(elements.nameInput, false);
    setFieldInvalid(elements.phoneInput, false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
