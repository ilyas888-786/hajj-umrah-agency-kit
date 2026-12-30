"use strict";
/* Hajj/Umrah Agency Kit — free starter kit.
   All data stays in the browser (localStorage). No server, no tracking.
   Sample names/amounts are fictional demo data. */
var STORAGE_KEY = "hajj-umrah-agency-kit-v1";

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
function money(v) { return num(v).toLocaleString("en-US", { maximumFractionDigits: 2 }); }
function balanceOf(booking) { return Math.max(0, num(booking.total) - num(booking.paid)); }
function statusOf(booking) {
  if (num(booking.total) > 0 && balanceOf(booking) <= 0) return "paid";
  if (num(booking.paid) > 0) return "partial";
  return "unpaid";
}
function totals(bookings) {
  var t = { bookings: bookings.length, seats: 0, billed: 0, received: 0, balance: 0, recovery: 0 };
  bookings.forEach(function (b) {
    t.seats += num(b.seats); t.billed += num(b.total);
    t.received += num(b.paid); t.balance += balanceOf(b);
  });
  t.recovery = t.billed > 0 ? Math.round((t.received / t.billed) * 1000) / 10 : 0;
  return t;
}
function filterBookings(bookings, query, status) {
  var q = String(query || "").trim().toLowerCase();
  return bookings.filter(function (b) {
    if (status && status !== "all" && statusOf(b) !== status) return false;
    if (!q) return true;
    var hay = [b.name, b.package, b.agent].map(function (v) {
      return String(v || "").toLowerCase();
    }).join(" ");
    return hay.indexOf(q) !== -1;
  });
}
function agentSummary(bookings) {
  var map = {};
  bookings.forEach(function (b) {
    var name = (b.agent || "").trim() || "(Direct)";
    if (!map[name]) map[name] = { agent: name, bookings: 0, seats: 0, billed: 0, received: 0, balance: 0 };
    var a = map[name];
    a.bookings += 1; a.seats += num(b.seats); a.billed += num(b.total);
    a.received += num(b.paid); a.balance += balanceOf(b);
  });
  return Object.keys(map).sort().map(function (k) { return map[k]; });
}
function sampleData() {
  return {
    bookings: [
      { id: "demo-1", name: "Ahmed Family (demo)", package: "Umrah 21 Nights", agent: "City Travels (demo)", seats: 4, total: 1200000, paid: 700000 },
      { id: "demo-2", name: "Fatima Group (demo)", package: "Hajj Economy", agent: "City Travels (demo)", seats: 10, total: 8500000, paid: 8500000 },
      { id: "demo-3", name: "Bilal Ahmed (demo)", package: "Umrah Ramadan", agent: "", seats: 2, total: 900000, paid: 0 }
    ],
    payments: [
      { id: "demo-p1", bookingId: "demo-1", amount: 700000, date: "2026-12-01", method: "Bank transfer", reference: "DEMO-TXN-001" },
      { id: "demo-p2", bookingId: "demo-2", amount: 8500000, date: "2026-12-05", method: "Bank transfer", reference: "DEMO-TXN-002" }
    ],
    flights: [
      { id: "demo-f1", flightNo: "DEMO-701", from: "Lahore", to: "Jeddah", date: "2027-01-15", passengers: 24 }
    ]
  };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { balanceOf: balanceOf, statusOf: statusOf, totals: totals, agentSummary: agentSummary, filterBookings: filterBookings, sampleData: sampleData, money: money };
}

if (typeof document !== "undefined") {
  var state = load();
  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) { var d = JSON.parse(raw); if (d && Array.isArray(d.bookings)) return d; }
    } catch (e) { /* fall through */ }
    return { bookings: [], payments: [], flights: [] };
  }
  function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function bookingById(id) { return state.bookings.filter(function (b) { return b.id === id; })[0]; }

  document.querySelectorAll(".tabs button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll(".tabs button").forEach(function (b) { b.classList.remove("active"); });
      document.querySelectorAll(".tab").forEach(function (t) { t.classList.remove("active"); });
      btn.classList.add("active");
      document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
    });
  });

  function render() {
    var t = totals(state.bookings);
    document.getElementById("kpi-bookings").textContent = t.bookings;
    document.getElementById("kpi-seats").textContent = t.seats;
    document.getElementById("kpi-billed").textContent = money(t.billed);
    document.getElementById("kpi-received").textContent = money(t.received);
    document.getElementById("kpi-balance").textContent = money(t.balance);
    document.getElementById("kpi-recovery").textContent = t.recovery + "%";

    var searchEl = document.getElementById("booking-search");
    var statusEl = document.getElementById("booking-status-filter");
    var visibleBookings = filterBookings(state.bookings, searchEl ? searchEl.value : "", statusEl ? statusEl.value : "all");
    var countEl = document.getElementById("booking-count");
    if (countEl) countEl.textContent = "Showing " + visibleBookings.length + " of " + state.bookings.length + " booking(s).";
    var bh = "<tr><th>Name</th><th>Package</th><th>Agent</th><th class='num'>Seats</th><th class='num'>Total</th><th class='num'>Paid</th><th class='num'>Balance</th><th>Status</th><th></th></tr>";
    visibleBookings.forEach(function (b) {
      var st = statusOf(b);
      bh += "<tr><td>" + esc(b.name) + "</td><td>" + esc(b.package) + "</td><td>" + esc(b.agent || "—") +
        "</td><td class='num'>" + num(b.seats) + "</td><td class='num'>" + money(b.total) +
        "</td><td class='num'>" + money(b.paid) + "</td><td class='num'>" + money(balanceOf(b)) +
        "</td><td><span class='pill " + st + "'>" + st + "</span></td>" +
        "<td><button class='btn small danger' data-del-booking='" + esc(b.id) + "'>Delete</button></td></tr>";
    });
    document.getElementById("table-bookings").innerHTML = visibleBookings.length ? bh :
      bh + "<tr><td colspan='9'>" + (state.bookings.length ? "No bookings match your search." : "No bookings yet.") + "</td></tr>";

    var ah = "<tr><th>Agent</th><th class='num'>Bookings</th><th class='num'>Seats</th><th class='num'>Billed</th><th class='num'>Received</th><th class='num'>Balance</th></tr>";
    agentSummary(state.bookings).forEach(function (a) {
      ah += "<tr><td>" + esc(a.agent) + "</td><td class='num'>" + a.bookings + "</td><td class='num'>" + a.seats +
        "</td><td class='num'>" + money(a.billed) + "</td><td class='num'>" + money(a.received) +
        "</td><td class='num'>" + money(a.balance) + "</td></tr>";
    });
    document.getElementById("table-agents").innerHTML = state.bookings.length ? ah : ah + "<tr><td colspan='6'>No agents yet.</td></tr>";

    var sel = document.getElementById("payment-booking");
    sel.innerHTML = state.bookings.map(function (b) {
      return "<option value='" + esc(b.id) + "'>" + esc(b.name) + " (balance " + money(balanceOf(b)) + ")</option>";
    }).join("");

    var ph = "<tr><th>Date</th><th>Booking</th><th class='num'>Amount</th><th>Method</th><th>Reference</th><th></th></tr>";
    state.payments.slice().reverse().forEach(function (p) {
      var b = bookingById(p.bookingId);
      ph += "<tr><td>" + esc(p.date) + "</td><td>" + esc(b ? b.name : "(deleted booking)") +
        "</td><td class='num'>" + money(p.amount) + "</td><td>" + esc(p.method) + "</td><td>" + esc(p.reference || "—") +
        "</td><td><button class='btn small' data-receipt='" + esc(p.id) + "'>Receipt</button> " +
        "<button class='btn small danger' data-del-payment='" + esc(p.id) + "'>Delete</button></td></tr>";
    });
    document.getElementById("table-payments").innerHTML = state.payments.length ? ph : ph + "<tr><td colspan='6'>No payments yet.</td></tr>";

    var fh = "<tr><th>Flight</th><th>From</th><th>To</th><th>Date</th><th class='num'>Passengers</th><th></th></tr>";
    state.flights.forEach(function (f) {
      fh += "<tr><td>" + esc(f.flightNo) + "</td><td>" + esc(f.from) + "</td><td>" + esc(f.to) + "</td><td>" +
        esc(f.date || "—") + "</td><td class='num'>" + num(f.passengers) +
        "</td><td><button class='btn small danger' data-del-flight='" + esc(f.id) + "'>Delete</button></td></tr>";
    });
    document.getElementById("table-flights").innerHTML = state.flights.length ? fh : fh + "<tr><td colspan='6'>No flights yet.</td></tr>";
  }

  document.getElementById("form-booking").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = new FormData(e.target);
    state.bookings.push({
      id: uid(), name: f.get("name"), package: f.get("package"), agent: f.get("agent"),
      seats: num(f.get("seats")), total: num(f.get("total")), paid: num(f.get("paid"))
    });
    save(); render(); e.target.reset();
  });

  document.getElementById("form-payment").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = new FormData(e.target);
    var booking = bookingById(f.get("bookingId"));
    if (!booking) { alert("Please add a booking first."); return; }
    var amount = num(f.get("amount"));
    state.payments.push({
      id: uid(), bookingId: booking.id, amount: amount,
      date: f.get("date"), method: f.get("method"), reference: f.get("reference")
    });
    booking.paid = num(booking.paid) + amount;
    save(); render(); e.target.reset();
  });

  document.getElementById("form-flight").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = new FormData(e.target);
    state.flights.push({
      id: uid(), flightNo: f.get("flightNo"), from: f.get("from"), to: f.get("to"),
      date: f.get("date"), passengers: num(f.get("passengers"))
    });
    save(); render(); e.target.reset();
  });

  document.body.addEventListener("click", function (e) {
    var el = e.target;
    function drop(list, id) { return list.filter(function (x) { return x.id !== id; }); }
    if (el.dataset.delBooking && confirm("Delete this booking?")) {
      state.bookings = drop(state.bookings, el.dataset.delBooking); save(); render();
    } else if (el.dataset.delFlight && confirm("Delete this flight?")) {
      state.flights = drop(state.flights, el.dataset.delFlight); save(); render();
    } else if (el.dataset.delPayment && confirm("Delete this payment? The booking paid amount will be reduced.")) {
      var p = state.payments.filter(function (x) { return x.id === el.dataset.delPayment; })[0];
      if (p) { var b = bookingById(p.bookingId); if (b) b.paid = Math.max(0, num(b.paid) - num(p.amount)); }
      state.payments = drop(state.payments, el.dataset.delPayment); save(); render();
    } else if (el.dataset.receipt) {
      var pay = state.payments.filter(function (x) { return x.id === el.dataset.receipt; })[0];
      if (!pay) return;
      var bk = bookingById(pay.bookingId);
      document.getElementById("receipt-body").innerHTML =
        "<div class='receipt'><h2>Payment Receipt</h2><p class='note'>Hajj/Umrah Agency Kit</p>" +
        "<div class='line'><span>Received from</span><strong>" + esc(bk ? bk.name : "—") + "</strong></div>" +
        "<div class='line'><span>Package</span><span>" + esc(bk ? bk.package : "—") + "</span></div>" +
        "<div class='line'><span>Amount</span><strong>" + money(pay.amount) + "</strong></div>" +
        "<div class='line'><span>Date</span><span>" + esc(pay.date) + "</span></div>" +
        "<div class='line'><span>Method</span><span>" + esc(pay.method) + "</span></div>" +
        "<div class='line'><span>Reference</span><span>" + esc(pay.reference || "—") + "</span></div>" +
        "<div class='line'><span>Balance remaining</span><strong>" + money(bk ? balanceOf(bk) : 0) + "</strong></div></div>";
      document.getElementById("receipt-modal").hidden = false;
    }
  });
  document.getElementById("receipt-close").addEventListener("click", function () {
    document.getElementById("receipt-modal").hidden = true;
  });

  document.getElementById("btn-sample").addEventListener("click", function () {
    if (state.bookings.length && !confirm("Replace current data with fictional sample data?")) return;
    state = sampleData(); save(); render();
  });
  document.getElementById("btn-clear").addEventListener("click", function () {
    if (!confirm("Clear ALL data in this browser?")) return;
    state = { bookings: [], payments: [], flights: [] }; save(); render();
  });
  document.getElementById("btn-export").addEventListener("click", function () {
    var blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "agency-kit-backup.json"; a.click();
    URL.revokeObjectURL(a.href);
  });
  document.getElementById("file-import").addEventListener("change", function (e) {
    var file = e.target.files[0]; if (!file) return;
    file.text().then(function (text) {
      var d = JSON.parse(text);
      if (!d || !Array.isArray(d.bookings)) throw new Error("bad file");
      state = { bookings: d.bookings, payments: d.payments || [], flights: d.flights || [] };
      save(); render(); alert("Backup imported.");
    }).catch(function () { alert("Could not import that file."); });
  });

  ["booking-search", "booking-status-filter"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener("input", render);
  });

  var dateInput = document.querySelector("#form-payment input[name=date]");
  if (dateInput) dateInput.value = new Date().toISOString().slice(0, 10);
  render();
}
