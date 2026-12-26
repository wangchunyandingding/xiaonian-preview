/* 官网搭建要点 · 18 个要点 + 4 步计划互动自查。进度仅保存在本机 localStorage。 */
(function () {
  'use strict';

  var dataEl = document.getElementById('wc-data');
  if (!dataEl) return;

  var GROUPS;
  try { GROUPS = JSON.parse(dataEl.textContent); } catch (e) { return; }
  if (!Array.isArray(GROUPS) || !GROUPS.length) return;

  var flat = [];
  GROUPS.forEach(function (g) {
    g.items.forEach(function (it) {
      flat.push({ id: it.id, groupId: g.id, title: it.title });
    });
  });
  if (!flat.length) return;

  var STORAGE_KEY = 'xn-website-checklist-v1';
  var CHECK_SVG = '<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true" focusable="false"><path d="M2.4 6.2l2.3 2.3 4.9-4.9" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  var state = { checked: {}, tab: GROUPS[0].id, active: GROUPS[0].items[0].id };

  function findGroup(id) {
    for (var i = 0; i < GROUPS.length; i++) { if (GROUPS[i].id === id) return GROUPS[i]; }
    return null;
  }
  function findItem(id) {
    for (var gi = 0; gi < GROUPS.length; gi++) {
      var g = GROUPS[gi];
      for (var ii = 0; ii < g.items.length; ii++) {
        if (g.items[ii].id === id) {
          var f = flat.filter(function (x) { return x.id === id; })[0];
          return { group: g, item: g.items[ii], groupIndex: gi, itemIndex: ii, flatIndex: f ? flat.indexOf(f) : -1 };
        }
      }
    }
    return null;
  }
  function currentGroup() { return findGroup(state.tab) || GROUPS[0]; }
  function currentFound() { return findItem(state.active) || findItem(GROUPS[0].items[0].id); }
  function isChecked(id) { return !!state.checked[id]; }
  function checkedCount() {
    var n = 0;
    for (var k = 0; k < flat.length; k++) { if (state.checked[flat[k].id]) n++; }
    return n;
  }
  function groupChecked(g) {
    var n = 0;
    for (var i = 0; i < g.items.length; i++) { if (state.checked[g.items[i].id]) n++; }
    return n;
  }
  function pickActive(g) {
    for (var i = 0; i < g.items.length; i++) { if (!state.checked[g.items[i].id]) return g.items[i].id; }
    return g.items[0].id;
  }
  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ---------- 读取本机保存的进度 ---------- */
  try {
    var raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      var saved = JSON.parse(raw);
      if (saved && typeof saved === 'object') {
        if (saved.checked && typeof saved.checked === 'object') {
          Object.keys(saved.checked).forEach(function (id) {
            if (saved.checked[id] && findItem(id)) state.checked[id] = true;
          });
        }
        if (findItem(saved.active)) state.active = saved.active;
        if (findGroup(saved.tab)) state.tab = saved.tab;
        var found = findItem(state.active);
        if (found) state.tab = found.group.id;
        else state.active = pickActive(currentGroup());
      }
    }
  } catch (e) { /* localStorage 不可用时仍可正常浏览与勾选 */ }

  function save() {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  /* ---------- DOM ---------- */
  function $(id) { return document.getElementById(id); }
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.wc-tab'));
  var panel = $('wc-panel');
  if (!panel) return;
  var taskKicker = $('wc-task-kicker'), taskTitle = $('wc-task-title'), taskSummary = $('wc-task-summary');
  var groupCount = $('wc-group-count'), groupBar = $('wc-group-bar'), groupFill = $('wc-group-fill');
  var itemsEl = $('wc-items'), resetBtn = $('wc-reset');
  var stage = $('wc-stage'), stateText = $('wc-state-text'), itemCount = $('wc-item-count');
  var itemKicker = $('wc-item-kicker'), itemTitle = $('wc-item-title'), itemBody = $('wc-item-body');
  var pitfallLabel = $('wc-pitfall-label'), pitfallText = $('wc-pitfall-text');
  var sampleLabel = $('wc-sample-label'), sampleText = $('wc-sample-text'), sampleTags = $('wc-sample-tags');
  var markBtn = $('wc-mark'), markText = $('wc-mark-text'), prevBtn = $('wc-prev'), nextBtn = $('wc-next');
  var live = $('wc-live');
  var refTitle = $('wc-ref-title'), sourcesEl = $('wc-sources');
  var totalCount = $('wc-total-count'), totalBar = $('wc-total-bar'), totalFill = $('wc-total-fill');
  var segs = Array.prototype.slice.call(document.querySelectorAll('.wc-seg'));

  var confirmReset = false, resetTimer = null;

  function announce(msg) {
    if (!live) return;
    live.textContent = '';
    window.setTimeout(function () { live.textContent = msg; }, 30);
  }

  function paintReset() {
    if (!resetBtn) return;
    if (confirmReset) {
      resetBtn.disabled = false;
      resetBtn.classList.add('is-confirm');
      resetBtn.textContent = '再点一次确认重置';
    } else {
      resetBtn.classList.remove('is-confirm');
      resetBtn.textContent = '重置进度';
      resetBtn.disabled = checkedCount() === 0;
    }
  }
  function cancelResetConfirm() {
    if (resetTimer) { window.clearTimeout(resetTimer); resetTimer = null; }
    confirmReset = false;
    paintReset();
  }

  function renderTabs() {
    tabs.forEach(function (btn) {
      var id = btn.getAttribute('data-group');
      var active = id === state.tab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      btn.tabIndex = active ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', 'wc-tab-' + state.tab);
  }

  function renderTask() {
    var g = currentGroup();
    var done = groupChecked(g), n = g.items.length;
    taskKicker.textContent = '核对任务 · ' + g.short;
    taskTitle.textContent = g.title;
    taskSummary.textContent = g.summary;
    groupCount.textContent = done + ' / ' + n;
    groupBar.setAttribute('aria-valuenow', String(done));
    groupBar.setAttribute('aria-valuemax', String(n));
    groupFill.style.width = (n ? (done / n) * 100 : 0) + '%';

    itemsEl.innerHTML = g.items.map(function (it) {
      var doneItem = isChecked(it.id);
      var active = it.id === state.active;
      return '<button type="button" class="wc-item' + (active ? ' is-active' : '') + (doneItem ? ' is-done' : '') + '"' +
        ' data-item="' + escapeHtml(it.id) + '" aria-current="' + (active ? 'true' : 'false') + '">' +
        '<span class="wc-item-dot" aria-hidden="true">' + (doneItem ? CHECK_SVG : escapeHtml(it.no)) + '</span>' +
        '<span class="wc-item-label">' + escapeHtml(it.title) + '</span></button>';
    }).join('');
  }

  function renderStage() {
    var found = currentFound();
    if (!found) return;
    var g = found.group, it = found.item, done = isChecked(it.id);
    stage.classList.toggle('is-checked', done);
    stateText.textContent = done ? '已核对' : '待核对';
    itemCount.textContent = '第 ' + (found.flatIndex + 1) + ' / ' + flat.length + ' 项';
    itemKicker.textContent = it.kicker;
    itemTitle.textContent = it.title;
    itemBody.textContent = it.body;
    pitfallLabel.textContent = it.pitfallLabel || '容易踩的坑';
    pitfallText.textContent = it.pitfall;
    sampleLabel.textContent = it.sampleLabel || '官网可以这样写';
    sampleText.textContent = it.sample;
    sampleTags.innerHTML = (it.tags || []).map(function (t) {
      return '<span>' + escapeHtml(t) + '</span>';
    }).join('');
    markBtn.classList.toggle('is-done', done);
    markBtn.setAttribute('aria-pressed', done ? 'true' : 'false');
    markText.textContent = done ? '已核对 · 点击取消' : (it.markLabel || '标记为已核对');
    prevBtn.disabled = found.flatIndex <= 0;
    nextBtn.disabled = found.flatIndex >= flat.length - 1;
  }

  function renderRef() {
    var g = currentGroup();
    refTitle.textContent = g.refTitle || '这一组要拿出来的材料';
    sourcesEl.innerHTML = (g.sources || []).map(function (s) {
      return '<div class="wc-source"><span class="wc-source-tag">' + escapeHtml(s.tag) + '</span>' +
        '<span class="wc-source-name">' + escapeHtml(s.name) + '</span>' +
        '<span class="wc-source-meta">' + escapeHtml(s.meta) + '</span></div>';
    }).join('');

    var done = checkedCount(), total = flat.length;
    totalCount.textContent = done + ' / ' + total;
    totalBar.setAttribute('aria-valuenow', String(done));
    totalBar.setAttribute('aria-valuemax', String(total));
    totalFill.style.width = (total ? (done / total) * 100 : 0) + '%';

    segs.forEach(function (seg) {
      var sg = findGroup(seg.getAttribute('data-group'));
      if (!sg) return;
      var sd = groupChecked(sg), sn = sg.items.length;
      var bar = seg.querySelector('i');
      if (bar) bar.style.width = (sn ? (sd / sn) * 100 : 0) + '%';
      seg.setAttribute('title', sg.short + ' ' + sd + ' / ' + sn);
    });
  }

  function renderAll() {
    renderTabs();
    renderTask();
    renderStage();
    renderRef();
    paintReset();
  }

  /* ---------- 交互 ---------- */
  function selectGroup(id, focusTab) {
    var g = findGroup(id);
    if (!g) return;
    cancelResetConfirm();
    state.tab = g.id;
    state.active = pickActive(g);
    save();
    renderAll();
    announce('已切换到：' + g.title + '，本组 ' + g.items.length + ' 项。');
    if (focusTab) {
      var btn = tabs.filter(function (t) { return t.getAttribute('data-group') === id; })[0];
      if (btn) btn.focus();
    }
  }

  tabs.forEach(function (btn) {
    btn.addEventListener('click', function () { selectGroup(btn.getAttribute('data-group'), false); });
    btn.addEventListener('keydown', function (ev) {
      var key = ev.key, idx = tabs.indexOf(btn), next = -1;
      if (key === 'ArrowRight' || key === 'ArrowDown') next = (idx + 1) % tabs.length;
      else if (key === 'ArrowLeft' || key === 'ArrowUp') next = (idx - 1 + tabs.length) % tabs.length;
      else if (key === 'Home') next = 0;
      else if (key === 'End') next = tabs.length - 1;
      if (next < 0) return;
      ev.preventDefault();
      selectGroup(tabs[next].getAttribute('data-group'), true);
    });
  });

  itemsEl.addEventListener('click', function (ev) {
    var btn = ev.target.closest ? ev.target.closest('.wc-item') : null;
    if (!btn) return;
    var id = btn.getAttribute('data-item'), found = findItem(id);
    if (!found) return;
    cancelResetConfirm();
    state.active = id;
    state.tab = found.group.id;
    save();
    renderAll();
    var fresh = itemsEl.querySelector('[data-item="' + id + '"]');
    if (fresh) fresh.focus({ preventScroll: true });
  });

  markBtn.addEventListener('click', function () {
    cancelResetConfirm();
    var found = currentFound();
    if (!found) return;
    var it = found.item, nowDone = !isChecked(it.id);
    if (nowDone) state.checked[it.id] = true; else delete state.checked[it.id];
    save();
    renderTask();
    renderStage();
    renderRef();
    paintReset();
    var msg = (nowDone ? '已标记「' : '已取消「') + it.title + (nowDone ? '」为已核对。' : '」的已核对标记。');
    if (checkedCount() === flat.length) msg += '全部 ' + flat.length + ' 项已核对完成。';
    announce(msg);
  });

  function move(delta) {
    var found = currentFound();
    if (!found) return;
    var target = flat[found.flatIndex + delta];
    if (!target) return;
    cancelResetConfirm();
    state.active = target.id;
    state.tab = target.groupId;
    save();
    renderAll();
    announce('已切换到：' + target.title + '。');
  }
  prevBtn.addEventListener('click', function () { move(-1); });
  nextBtn.addEventListener('click', function () { move(1); });

  resetBtn.addEventListener('click', function () {
    if (checkedCount() === 0) return;
    if (!confirmReset) {
      confirmReset = true;
      paintReset();
      resetTimer = window.setTimeout(cancelResetConfirm, 3500);
      announce('再次点击重置进度，将清除全部已核对标记。');
      return;
    }
    if (resetTimer) { window.clearTimeout(resetTimer); resetTimer = null; }
    confirmReset = false;
    state.checked = {};
    save();
    renderAll();
    announce('已重置全部核对进度。');
  });

  renderAll();
})();
