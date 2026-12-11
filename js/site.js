(function () {
  "use strict";
  var C = window.CS_CONTENT || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  /* ---- Header: shadow once scrolled ---- */
  var header = $(".site-header");
  var onScroll = function () { if (header) header.classList.toggle("is-scrolled", window.scrollY > 8); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---- Mobile menu ---- */
  var toggle = $(".menu-toggle"), nav = $("#site-nav");
  if (toggle && nav) {
    var setMenu = function (open) {
      if (open && header) nav.style.setProperty("--nav-top", Math.round(header.getBoundingClientRect().bottom) + "px");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      nav.classList.toggle("is-open", open);
      document.body.classList.toggle("menu-open", open);
    };
    toggle.addEventListener("click", function () { setMenu(toggle.getAttribute("aria-expanded") !== "true"); });
    $$("a", nav).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("is-open")) { setMenu(false); toggle.focus(); } });
    window.addEventListener("resize", function () { if (window.innerWidth > 900) setMenu(false); });
  }

  /* ---- Real-content blocks: show only what the clinic has supplied ---- */
  var has = {
    stats: (C.stats || []).length > 0,
    rating: !!(C.rating && C.rating.score),
    testimonials: (C.testimonials || []).length > 0,
    beforeAfter: (C.beforeAfter || []).length > 0,
    team: (C.team || []).length > 0,
    hours: (C.hours || []).length > 0
  };
  $$("[data-needs]").forEach(function (el) {
    var keys = el.getAttribute("data-needs").split(",");
    el.hidden = !keys.some(function (k) { return has[k.trim()]; });
  });

  $$('[data-render="stats"]').forEach(function (el) {
    el.innerHTML = (C.stats || []).map(function (s) {
      return '<div class="stat"><strong>' + esc(s.value) + "</strong><span>" + esc(s.label) + "</span></div>";
    }).join("");
    el.hidden = !has.stats;
  });
  $$('[data-render="rating"]').forEach(function (el) {
    if (!has.rating) { el.hidden = true; return; }
    var r = C.rating;
    var text = r.score + " out of 5 from " + r.count + " " + r.source + " reviews";
    el.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="#E7B548" d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z"/></svg>' +
      (r.url ? '<a class="text-link" href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(text) + "</a>" : "<span>" + esc(text) + "</span>");
  });
  $$('[data-render="testimonials"]').forEach(function (el) {
    var max = parseInt(el.getAttribute("data-max") || "6", 10);
    el.innerHTML = (C.testimonials || []).slice(0, max).map(function (t) {
      return '<figure class="quote"><blockquote>“' + esc(t.quote) + '”</blockquote><figcaption>' + esc(t.name) +
        (t.detail ? "<span>" + esc(t.detail) + "</span>" : "") + "</figcaption></figure>";
    }).join("");
    el.hidden = !has.testimonials;
  });
  $$('[data-render="beforeAfter"]').forEach(function (el) {
    var p = (C.beforeAfter || [])[0];
    if (!p) { el.hidden = true; return; }
    el.innerHTML = '<img src="' + esc(p.before) + '" alt="Before: ' + esc(p.label) + '" loading="lazy">' +
      '<img class="ba-after" src="' + esc(p.after) + '" alt="After: ' + esc(p.label) + '" loading="lazy">' +
      '<span class="ba-handle" aria-hidden="true"></span>' +
      '<input type="range" min="0" max="100" value="50" aria-label="Slide to compare before and after ' + esc(p.label) + '">';
    var range = $("input", el);
    range.addEventListener("input", function () { el.style.setProperty("--pos", range.value + "%"); });
  });
  $$('[data-render="team"]').forEach(function (el) {
    el.innerHTML = (C.team || []).map(function (m) {
      return '<figure><img src="' + esc(m.photo) + '" alt="' + esc(m.name) + '" loading="lazy"><div><h3>' + esc(m.name) + '</h3><p class="lede" style="font-size:1rem">' + esc(m.role) + "</p></div></figure>";
    }).join("");
  });
  $$('[data-render="hours"]').forEach(function (el) {
    if (has.hours) {
      el.innerHTML = C.hours.map(function (h) { return "<li>" + esc(h[0]) + ": " + esc(h[1]) + "</li>"; }).join("");
    }
  });

  /* ---- Booking forms ---- */
  var PHONE = /^(?:\+?234|0)[789][01]\d{8}$/;
  var params = new URLSearchParams(window.location.search);
  var preService = params.get("service");

  $$("form[data-booking]").forEach(function (form) {
    var select = $('select[name="service"]', form);
    if (preService && select) {
      $$("option", select).forEach(function (o) { if (o.value === preService) select.value = preService; });
    }
    var dateInput = $('input[type="date"]', form);
    if (dateInput) dateInput.min = new Date().toISOString().slice(0, 10);

    var setError = function (name, msg) {
      var field = form.elements[name] && form.elements[name].closest(".field");
      var out = $("#" + form.id + "-" + name + "-error");
      if (field) { if (msg) field.setAttribute("data-invalid", ""); else field.removeAttribute("data-invalid"); }
      if (form.elements[name] && form.elements[name].setAttribute) form.elements[name].setAttribute("aria-invalid", msg ? "true" : "false");
      if (out) out.textContent = msg || "";
    };

    var validate = function () {
      var ok = true, first = null;
      var name = form.elements.name.value.trim();
      var phone = form.elements.phone.value.replace(/[\s()-]/g, "");
      var checks = [
        ["name", name.length < 2 ? "Enter your name so we know who to expect." : ""],
        ["phone", !PHONE.test(phone) ? "Enter a Nigerian phone number, e.g. 0803 123 4567." : ""],
        ["service", form.elements.service && !form.elements.service.value ? "Choose what you need help with." : ""]
      ];
      if (form.elements.consent) checks.push(["consent", !form.elements.consent.checked ? "Tick the box so we can contact you about this booking." : ""]);
      checks.forEach(function (c) {
        setError(c[0], c[1]);
        if (c[1]) { ok = false; if (!first) first = form.elements[c[0]]; }
      });
      if (first) first.focus();
      return ok;
    };

    $$("input, select, textarea", form).forEach(function (el) {
      el.addEventListener("input", function () { if (el.closest(".field") && el.closest(".field").hasAttribute("data-invalid")) setError(el.name, ""); });
      el.addEventListener("change", function () { if (el.type === "checkbox") setError(el.name, ""); });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form.elements.botcheck && form.elements.botcheck.checked) return;
      if (!validate()) return;

      var v = function (n) { return form.elements[n] ? form.elements[n].value.trim() : ""; };
      var lines = [
        "Hello Confident Smile, I'd like to book a consultation.",
        "",
        "Name: " + v("name"),
        "Phone: " + v("phone"),
        "Service: " + (select && select.value ? select.options[select.selectedIndex].text : "Not sure yet")
      ];
      if (v("date")) lines.push("Preferred date: " + new Date(v("date") + "T12:00").toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" }));
      if (v("time")) lines.push("Preferred time: " + v("time"));
      if (v("message")) lines.push("Note: " + v("message"));
      var waUrl = "https://wa.me/" + (C.whatsapp || "2348052294018") + "?text=" + encodeURIComponent(lines.join("\n"));

      // Open WhatsApp straight away (inside the click) so pop-up blockers allow it
      // (no "noopener" feature: with it, window.open always returns null)
      var win = window.open(waUrl, "_blank");
      if (win) { try { win.opener = null; } catch (err) {} }

      var waLink = $(".js-wa-again", form);
      if (waLink) waLink.href = waUrl;
      var status = $(".js-email-status", form);

      if (C.web3formsKey) {
        var data = new FormData(form);
        data.append("access_key", C.web3formsKey);
        data.append("subject", "New consultation request: " + v("name"));
        data.append("from_name", "Confident Smile website");
        fetch("https://api.web3forms.com/submit", { method: "POST", body: data, headers: { Accept: "application/json" } })
          .then(function (r) { return r.json(); })
          .then(function (j) { if (status) status.textContent = j.success ? "A copy has also gone to the clinic's email." : "We couldn't email the clinic a copy, so please send the WhatsApp message."; })
          .catch(function () { if (status) status.textContent = "We couldn't email the clinic a copy, so please send the WhatsApp message."; });
      } else if (status) {
        status.textContent = "";
      }

      form.classList.add("is-sent");
      var ok = $(".form-success", form);
      if (ok) { ok.setAttribute("tabindex", "-1"); ok.focus({ preventScroll: true }); }
      if (!win) window.location.href = waUrl;
    });

    var again = $(".js-book-again", form);
    if (again) again.addEventListener("click", function () { form.reset(); form.classList.remove("is-sent"); form.elements.name.focus(); });
  });

  /* ---- Year ---- */
  $$(".js-year").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
