/* Vertical tabs for the query console and the table browser. */
document.querySelectorAll('.dq').forEach(function (box) {
  var tabs = Array.prototype.slice.call(box.querySelectorAll('[role=tab]'));
  function pick(i, focus) {
    tabs.forEach(function (t, j) {
      t.setAttribute('aria-selected', String(i === j)); t.tabIndex = i === j ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).classList.toggle('on', i === j);
    });
    if (focus) tabs[i].focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { pick(i); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      if (d) { e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true); }
    });
  });
  function fromHash() {
    var id = location.hash.slice(1), i = tabs.findIndex(function (t) { return t.getAttribute('aria-controls') === id; });
    if (id && i > -1) { pick(i); box.scrollIntoView(); }
  }
  addEventListener('hashchange', fromHash); fromHash();
});
