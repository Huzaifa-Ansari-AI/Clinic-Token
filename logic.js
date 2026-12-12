const DEFAULT_DAILY_LIMIT = 20;
const VALID_STATUSES = {
  waiting: true,
  called: true,
  cancelled: true
};

function cloneToken(entry) {
  return {
    token: entry.token,
    name: entry.name,
    phone: entry.phone,
    status: entry.status
  };
}

function parseName(rawName) {
  if (typeof rawName !== "string") {
    return { ok: false, error: "Patient name is required." };
  }
  const trimmed = rawName.trim();
  if (!trimmed) {
    return { ok: false, error: "Patient name is required." };
  }
  if (!/\p{L}/u.test(trimmed)) {
    return { ok: false, error: "Patient name must include letters." };
  }
  return { ok: true, value: trimmed };
}

function normalizePhone(phone) {
  return phone.replace(/[\s-]+/g, "");
}

function parsePhone(rawPhone) {
  if (typeof rawPhone !== "string") {
    return { ok: false, error: "Phone number is required." };
  }
  const trimmed = rawPhone.trim();
  if (!trimmed) {
    return { ok: false, error: "Phone number is required." };
  }
  if (!/^[0-9\s-]+$/.test(trimmed)) {
    return { ok: false, error: "Phone number may contain digits, spaces, and dashes only." };
  }
  const normalized = normalizePhone(trimmed);
  if (!normalized) {
    return { ok: false, error: "Phone number must include at least one digit." };
  }
  return { ok: true, display: trimmed, normalized: normalized };
}

function resolveLimit(rawLimit) {
  if (typeof rawLimit === "number" && Number.isInteger(rawLimit) && rawLimit >= 0) {
    return rawLimit;
  }
  return DEFAULT_DAILY_LIMIT;
}

function sanitizeSavedTokens(rawTokens) {
  if (!Array.isArray(rawTokens)) {
    return [];
  }
  const safeList = [];
  const usedTokens = Object.create(null);
  for (let i = 0; i < rawTokens.length; i++) {
    const item = rawTokens[i];
    if (!item || typeof item !== "object") {
      continue;
    }
    if (
      typeof item.token !== "number" ||
      !Number.isInteger(item.token) ||
      item.token < 1 ||
      usedTokens[item.token] ||
      !VALID_STATUSES[item.status]
    ) {
      continue;
    }

    const nameCheck = parseName(item.name);
    const phoneCheck = parsePhone(item.phone);
    if (!nameCheck.ok || !phoneCheck.ok) {
      continue;
    }

    usedTokens[item.token] = true;
    safeList.push({
      token: item.token,
      name: nameCheck.value,
      phone: phoneCheck.display,
      status: item.status
    });
  }
  return safeList;
}

function createClinic(options) {
  const opts = options && typeof options === "object" ? options : {};
  const dailyLimit = resolveLimit(opts.limit);
  const tokenList = sanitizeSavedTokens(opts.tokens);

  let nextToken = 1;
  for (let i = 0; i < tokenList.length; i++) {
    if (tokenList[i].token >= nextToken) {
      nextToken = tokenList[i].token + 1;
    }
  }

  function countActiveTokens() {
    let active = 0;
    for (let i = 0; i < tokenList.length; i++) {
      if (tokenList[i].status !== "cancelled") {
        active += 1;
      }
    }
    return active;
  }

  function hasWaitingPhone(normalizedPhone) {
    for (let i = 0; i < tokenList.length; i++) {
      if (
        tokenList[i].status === "waiting" &&
        normalizePhone(tokenList[i].phone) === normalizedPhone
      ) {
        return true;
      }
    }
    return false;
  }

  function book(input) {
    if (!input || typeof input !== "object") {
      return { ok: false, error: "Patient name and phone number are required." };
    }

    const nameCheck = parseName(input.name);
    if (!nameCheck.ok) {
      return { ok: false, error: nameCheck.error };
    }

    const phoneCheck = parsePhone(input.phone);
    if (!phoneCheck.ok) {
      return { ok: false, error: phoneCheck.error };
    }

    if (hasWaitingPhone(phoneCheck.normalized)) {
      return { ok: false, error: "This phone number already has a waiting token." };
    }

    if (countActiveTokens() >= dailyLimit) {
      return { ok: false, error: "Daily limit of " + dailyLimit + " patients reached." };
    }

    const entry = {
      token: nextToken,
      name: nameCheck.value,
      phone: phoneCheck.display,
      status: "waiting"
    };
    nextToken += 1;
    tokenList.push(entry);

    return { ok: true, token: entry.token };
  }

  function findToken(tokenNumber) {
    for (let i = 0; i < tokenList.length; i++) {
      if (tokenList[i].token === tokenNumber) {
        return tokenList[i];
      }
    }
    return null;
  }

  function cancel(token) {
    if (typeof token !== "number" || !Number.isInteger(token) || token < 1) {
      return { ok: false, error: "Valid token number is required." };
    }

    const entry = findToken(token);
    if (!entry) {
      return { ok: false, error: "Token #" + token + " was not found." };
    }

    if (entry.status === "called") {
      return {
        ok: false,
        error: "Token #" + token + " has already been called and cannot be cancelled."
      };
    }

    if (entry.status === "cancelled") {
      return { ok: false, error: "Token #" + token + " is already cancelled." };
    }

    if (entry.status !== "waiting") {
      return { ok: false, error: "Only waiting tokens can be cancelled." };
    }

    entry.status = "cancelled";
    return { ok: true };
  }

  function callNext() {
    let nextEntry = null;
    for (let i = 0; i < tokenList.length; i++) {
      const entry = tokenList[i];
      if (entry.status !== "waiting") {
        continue;
      }
      if (!nextEntry || entry.token < nextEntry.token) {
        nextEntry = entry;
      }
    }

    if (!nextEntry) {
      return { ok: false, error: "No patients are waiting." };
    }

    nextEntry.status = "called";
    return { ok: true, token: nextEntry.token };
  }

  function getTokens() {
    return tokenList
      .slice()
      .sort(function (a, b) { return a.token - b.token; })
      .map(cloneToken);
  }

  return {
    book: book,
    cancel: cancel,
    callNext: callNext,
    getTokens: getTokens
  };
}
