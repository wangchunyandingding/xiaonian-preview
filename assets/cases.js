(function () {
  var chips = Array.prototype.slice.call(document.querySelectorAll(".cs-chip"));
  var cards = Array.prototype.slice.call(document.querySelectorAll("#cs-grid .cs-card"));
  var cases = Array.prototype.slice.call(document.querySelectorAll(".cs-case"));
  var counts = Array.prototype.slice.call(document.querySelectorAll(".js-cs-count"));
  if (!chips.length || !cards.length) return;

  function apply(filter) {
    var shown = 0;
    chips.forEach(function (chip) {
      var on = chip.getAttribute("data-filter") === filter;
      chip.setAttribute("aria-pressed", on ? "true" : "false");
    });
    cards.forEach(function (card) {
      var on = filter === "all" || card.getAttribute("data-industry") === filter;
      card.hidden = !on;
      if (on) shown += 1;
    });
    cases.forEach(function (item) {
      item.hidden = !(filter === "all" || item.getAttribute("data-industry") === filter);
    });
    counts.forEach(function (el) {
      el.textContent = "显示 " + shown + " / " + cards.length + " 个案例";
    });
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      apply(chip.getAttribute("data-filter") || "all");
    });
  });

  function revealHash() {
    if (!location.hash) return;
    var target = null;
    try {
      target = document.querySelector(location.hash);
    } catch (err) {
      return;
    }
    if (target && target.hidden) apply("all");
  }

  window.addEventListener("hashchange", revealHash);
  revealHash();
})();
