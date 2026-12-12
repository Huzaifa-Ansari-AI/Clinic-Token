// The 8 given tests. Do not change them. Add your own at the bottom.
function p(n) { return { name: "Patient " + n, phone: "0300-" + n }; }
function clinic(n) { const c = createClinic({ limit: 3 }); for (let i = 1; i <= n; i++) accepted(c.book(p(i)), "Booking " + i); return c; }
function statusOf(c, token) { const t = c.getTokens().find(x => x.token === token); return t ? t.status : "missing"; }

test("T1 (R1) The first patient gets token 1", () => {
  const r = clinic(0).book(p(1)); accepted(r); equal(r.token, 1, "Token");
});
test("T2 (R1) The second patient gets token 2", () => {
  const r = clinic(1).book(p(2)); accepted(r); equal(r.token, 2, "Token");
});
test("T3 (R2) The same phone cannot have two waiting tokens", () => {
  const c = clinic(1); refused(c.book(p(1))); equal(c.getTokens().length, 1, "Number of tokens");
});
test("T4 (R3) With a limit of 3, the fourth booking is refused", () => {
  const c = clinic(3); refused(c.book(p(4))); equal(c.getTokens().length, 3, "Number of tokens");
});
test("T5 (R4) Token 2 can be cancelled", () => {
  const c = clinic(3); accepted(c.cancel(2)); equal(statusOf(c, 2), "cancelled", "Status");
});
test("T6 (R3, R4) After token 2 is cancelled, the next booking gets token 4, not 2", () => {
  const c = clinic(3); refused(c.book(p(4)), "Booking when full"); c.cancel(2); const r = c.book(p(4)); accepted(r); equal(r.token, 4, "Token");
});
test("T7 (R5) Call next picks the lowest waiting token", () => {
  const c = clinic(3); c.cancel(1); const r = c.callNext(); accepted(r); equal(r.token, 2, "Token"); equal(statusOf(c, 2), "called", "Status");
});
test("T8 (R6) Nobody waiting gives a clear message", () => {
  refused(clinic(0).callNext());
});

// MY TESTS (T9-T14)
test("T9 (R2) Same phone in different formats cannot get two waiting tokens", () => {
  const c = createClinic({ limit: 20 });
  const first = c.book({ name: "Ali Raza", phone: "0300 1234567" });
  accepted(first, "First booking");
  refused(c.book({ name: "Ali Raza", phone: "0300-1234567" }), "Duplicate formatted phone");
  equal(c.getTokens().length, 1, "Number of tokens");
});

test("T10 (R1, R6) Invalid inputs are refused without changing state", () => {
  const c = createClinic({ limit: 20 });
  refused(c.book({ name: "", phone: "03001234567" }), "Empty name");
  refused(c.book({ name: "1234", phone: "03001234567" }), "Digits-only name");
  refused(c.book({ name: "Ali Raza", phone: "03AB-1234567" }), "Letters in phone");
  refused(c.book({ name: "Ali Raza", phone: "   -  " }), "Phone without digits");
  refused(c.book({}), "Missing fields");
  equal(c.getTokens().length, 0, "Number of tokens");
});

test("T11 (R2, R4, R5) Same phone can re-book after called or cancelled", () => {
  const c = createClinic({ limit: 20 });
  accepted(c.book({ name: "Ali Raza", phone: "0300-1234567" }), "First booking");
  accepted(c.callNext(), "Call next");
  const afterCalled = c.book({ name: "Ali Raza", phone: "0300 1234567" });
  accepted(afterCalled, "Re-book after called");
  equal(afterCalled.token, 2, "New token after called");

  accepted(c.cancel(2), "Cancel rebooked token");
  const afterCancelled = c.book({ name: "Ali Raza", phone: "03001234567" });
  accepted(afterCancelled, "Re-book after cancelled");
  equal(afterCancelled.token, 3, "New token after cancelled");
});

test("T12 (R4, R6) Cancelling missing, called, or cancelled tokens is refused", () => {
  const c = createClinic({ limit: 20 });
  accepted(c.book({ name: "Ali Raza", phone: "0300-1111111" }), "Booking 1");
  accepted(c.book({ name: "Sara Khan", phone: "0300-2222222" }), "Booking 2");

  refused(c.cancel(99), "Missing token");
  accepted(c.callNext(), "Call next");
  refused(c.cancel(1), "Called token");
  accepted(c.cancel(2), "Cancel waiting token");
  refused(c.cancel(2), "Already cancelled token");

  equal(statusOf(c, 1), "called", "Token 1 status");
  equal(statusOf(c, 2), "cancelled", "Token 2 status");
});

test("T13 (R3, R6) limit 0 refuses all bookings", () => {
  const c = createClinic({ limit: 0 });
  const r = c.book({ name: "Ali Raza", phone: "0300-1234567" });
  refused(r, "Booking at limit 0");
  equal(c.getTokens().length, 0, "Number of tokens");
});

test("T14 (R1, R3, R4, R7) Restored saved tokens keep status and next token continuity", () => {
  const saved = [
    { token: 1, name: "Ali Raza", phone: "0300-1111111", status: "called" },
    { token: 2, name: "Sara Khan", phone: "0300-2222222", status: "waiting" },
    { token: 3, name: "Mina Asif", phone: "0300-3333333", status: "cancelled" }
  ];
  const c = createClinic({ limit: 20, tokens: saved });

  equal(c.getTokens().length, 3, "Restored token count");
  equal(statusOf(c, 1), "called", "Token 1 status");
  equal(statusOf(c, 2), "waiting", "Token 2 status");
  equal(statusOf(c, 3), "cancelled", "Token 3 status");

  const r = c.book({ name: "New Patient", phone: "0300-4444444" });
  accepted(r, "Booking after restore");
  equal(r.token, 4, "Next token continues after max (highest was cancelled)");
});

test("T15 (R7) Invalid or duplicate saved tokens are dropped safely", () => {
  const c = createClinic({
    limit: 20,
    tokens: [
      { token: 1, name: "Ali Raza", phone: "0300 1111111", status: "waiting" },
      { token: 1, name: "Duplicate Token", phone: "0300 2222222", status: "waiting" },
      { token: 2, name: "", phone: "0300 3333333", status: "waiting" },
      { token: 3, name: "Sara Khan", phone: "03AB", status: "waiting" },
      { token: 4, name: "Mina Asif", phone: "0300 4444444", status: "bogus" },
      { token: 5, name: "Umar Farooq", phone: "0300 5555555", status: "called" }
    ]
  });

  const tokens = c.getTokens();
  equal(tokens.length, 2, "Valid saved token count");
  equal(tokens[0].token, 1, "First valid saved token");
  equal(tokens[1].token, 5, "Second valid saved token");
  equal(statusOf(c, 5), "called", "Restored status");

  const r = c.book({ name: "New Patient", phone: "0300-6666666" });
  accepted(r, "Booking after invalid saved data");
  equal(r.token, 6, "Next token after highest valid token");
});

test("T16 (R7) Saved tokens and getTokens copies cannot corrupt clinic state", () => {
  const saved = [{ token: 1, name: "Ali Raza", phone: "0300-1111111", status: "waiting" }];
  const c = createClinic({ limit: 20, tokens: saved });

  saved[0].status = "cancelled";
  saved[0].name = "Changed";
  equal(statusOf(c, 1), "waiting", "Status after caller mutation");

  const copy = c.getTokens();
  copy[0].status = "called";
  copy[0].name = "Changed";
  equal(statusOf(c, 1), "waiting", "Status after getTokens mutation");
  equal(c.getTokens()[0].name, "Ali Raza", "Name after getTokens mutation");
});
