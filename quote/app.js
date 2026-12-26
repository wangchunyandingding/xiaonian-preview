/* 晓年科技 · 商务报价页交互 */
(function () {
  'use strict';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) document.documentElement.classList.add('no-motion');

  /* ------------------------------------------------------------
     Header, progress, scrollspy
     ------------------------------------------------------------ */
  var header = document.getElementById('siteHeader');
  var progress = document.getElementById('scrollProgress');
  var mobileNav = document.getElementById('mobileNav');
  var navToggle = document.getElementById('navToggle');
  var sections = Array.prototype.slice.call(document.querySelectorAll('[data-section]'));
  var quickLinks = Array.prototype.slice.call(document.querySelectorAll('[data-quick]'));
  var currentSection = null;
  var ticking = false;

  function headerOffset() {
    return header.getBoundingClientRect().height + 96;
  }

  function updateNav() {
    var y = window.scrollY || window.pageYOffset;
    var solid = y > 24;
    header.classList.toggle('is-solid', solid);

    var doc = document.documentElement;
    var scrollable = Math.max(1, doc.scrollHeight - window.innerHeight);
    progress.style.transform = 'scaleX(' + Math.min(1, Math.max(0, y / scrollable)) + ')';

    var probe = y + headerOffset();
    var active = '';
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].offsetTop <= probe) active = sections[i].id;
    }
    if (y > 0 && window.innerHeight + y >= doc.scrollHeight - 6) {
      active = sections[sections.length - 1].id;
    }
    if (active !== currentSection) {
      currentSection = active;
      quickLinks.forEach(function (a) {
        a.classList.toggle('is-active', a.getAttribute('data-quick') === active);
      });
    }
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      updateNav();
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  updateNav();

  /* 主导航：移动端抽屉 + 下拉面板外部点击 / Escape 关闭（与官网页头交互一致） */
  var desktopQuery = window.matchMedia('(min-width: 1025px)');

  function setNavOpen(open) {
    header.classList.toggle('nav-open', open);
    if (navToggle) navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  if (navToggle && mobileNav) {
    navToggle.addEventListener('click', function (e) {
      e.stopPropagation();
      setNavOpen(!header.classList.contains('nav-open'));
    });
    mobileNav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setNavOpen(false);
    });
    document.addEventListener('click', function (e) {
      if (header.classList.contains('nav-open') && !e.target.closest('.site-header')) setNavOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !header.classList.contains('nav-open')) return;
      setNavOpen(false);
      navToggle.focus();
    });
    var onDesktopChange = function (e) { if (e.matches) setNavOpen(false); };
    if (desktopQuery.addEventListener) desktopQuery.addEventListener('change', onDesktopChange);
    else if (desktopQuery.addListener) desktopQuery.addListener(onDesktopChange);
  }

  var disclosures = Array.prototype.slice.call(document.querySelectorAll('.nav-sub__disclosure'));
  function syncDisclosure(d) {
    var wrap = d.closest('.nav-sub');
    if (wrap) wrap.classList.toggle('is-open', d.open);
  }
  disclosures.forEach(function (d) {
    d.addEventListener('toggle', function () { syncDisclosure(d); });
    syncDisclosure(d);
  });
  function closeDisclosures() {
    disclosures.forEach(function (d) { if (d.open) d.open = false; syncDisclosure(d); });
  }
  document.addEventListener('click', function (e) {
    disclosures.forEach(function (d) {
      var wrap = d.closest('.nav-sub');
      if (d.open && wrap && !wrap.contains(e.target)) { d.open = false; syncDisclosure(d); }
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeDisclosures();
  });

  /* ------------------------------------------------------------
     Scene category tabs
     ------------------------------------------------------------ */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.cat-btn'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('.scene-panel'));

  function activateTab(cat, moveFocus) {
    tabs.forEach(function (tab) {
      var on = tab.getAttribute('data-cat') === cat;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.tabIndex = on ? 0 : -1;
      if (on && moveFocus) tab.focus();
    });
    panels.forEach(function (panel) {
      var on = panel.getAttribute('data-cat') === cat;
      panel.hidden = !on;
      if (on) {
        panel.classList.remove('is-entering');
        // reflow to restart the entrance animation
        void panel.offsetWidth;
        if (!reduceMotion) panel.classList.add('is-entering');
      }
    });
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      activateTab(tab.getAttribute('data-cat'), false);
    });
    tab.addEventListener('keydown', function (e) {
      var idx = tabs.indexOf(tab);
      var next = -1;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      if (next >= 0) {
        e.preventDefault();
        activateTab(tabs[next].getAttribute('data-cat'), true);
      }
    });
  });

  /* ------------------------------------------------------------
     Quote estimator
     ------------------------------------------------------------ */
  var sceneCards = Array.prototype.slice.call(document.querySelectorAll('[data-scene]'));
  var sceneMap = {};
  sceneCards.forEach(function (card) {
    sceneMap[card.getAttribute('data-key')] = {
      key: card.getAttribute('data-key'),
      name: card.getAttribute('data-name'),
      low: parseFloat(card.getAttribute('data-min')),
      high: parseFloat(card.getAttribute('data-max')),
      card: card,
      button: card.querySelector('.scene-add'),
      picked: card.querySelector('.scene-picked b')
    };
  });

  var selected = [];
  var bar = document.getElementById('estimateBar');
  var estCount = document.getElementById('estCount');
  var estRange = document.getElementById('estRange');
  var dialog = document.getElementById('estimateDialog');
  var dialogBody = document.getElementById('dialogBody');
  var dialogFoot = document.getElementById('dialogFoot');
  var toast = document.getElementById('toast');
  var toastTimer = null;

  function money(n) {
    return '¥' + Number(n.toFixed(2)).toLocaleString('zh-CN', { maximumFractionDigits: 2 }) + ' 万';
  }

  function tierFor(index) {
    if (index === 0) return { rate: 1, label: '原价', cls: 'tier-1' };
    if (index === 1) return { rate: 0.85, label: '85 折', cls: 'tier-2' };
    return { rate: 0.75, label: '75 折', cls: 'tier-3' };
  }

  function calc() {
    var rows = selected.map(function (key, index) {
      var item = sceneMap[key];
      var tier = tierFor(index);
      return {
        key: key,
        name: item.name,
        low: item.low * tier.rate,
        high: item.high * tier.rate,
        baseLow: item.low,
        baseHigh: item.high,
        tier: tier,
        order: index + 1
      };
    });
    var totalLow = rows.reduce(function (sum, r) { return sum + r.low; }, 0);
    var totalHigh = rows.reduce(function (sum, r) { return sum + r.high; }, 0);
    return {
      rows: rows,
      totalLow: totalLow,
      totalHigh: totalHigh,
      maintainLow: totalLow * 0.2,
      maintainHigh: totalHigh * 0.2
    };
  }

  function syncCards() {
    sceneCards.forEach(function (card) {
      var key = card.getAttribute('data-key');
      var index = selected.indexOf(key);
      var on = index !== -1;
      card.classList.toggle('is-selected', on);
      var btn = card.querySelector('.scene-add');
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      var picked = card.querySelector('.scene-picked b');
      picked.textContent = index + 1;
    });
  }

  function syncBar() {
    if (!selected.length) {
      bar.hidden = true;
      return;
    }
    var result = calc();
    estCount.textContent = selected.length;
    estRange.textContent = money(result.totalLow) + '–' + money(result.totalHigh).replace('¥', '');
    var wasHidden = bar.hidden;
    bar.hidden = false;
    if (wasHidden) {
      // restart the entrance animation
      bar.style.animation = 'none';
      void bar.offsetWidth;
      bar.style.animation = '';
    }
  }

  function summaryHTML(result) {
    return '' +
      '<div class="est-summary">' +
        '<div class="est-sum-row main"><span>首年场景费参考（含多场景折扣）</span><strong class="num">' + money(result.totalLow) + '–' + money(result.totalHigh).replace('¥', '') + '</strong></div>' +
        '<div class="est-sum-row"><span>次年维护费参考 · 标准档 20%<small>专业档按 30% 计算</small></span><strong class="num">' + money(result.maintainLow) + '–' + money(result.maintainHigh).replace('¥', '') + '<span class="per-year">/ 年</span></strong></div>' +
      '</div>';
  }

  function renderDialog() {
    if (!selected.length) {
      dialogBody.innerHTML = '' +
        '<div class="est-empty">' +
          '<div class="empty-ico"><svg class="icon" aria-hidden="true"><use href="#i-calc"/></svg></div>' +
          '<strong>还没有选择场景</strong>' +
          '<p>从场景报价中挑出你关心的业务，我们会按多场景折扣自动汇总首年场景费与次年维护费参考。</p>' +
          '<button class="btn btn-dark" type="button" data-empty-close>去选择场景<svg class="icon" aria-hidden="true"><use href="#i-arrow"/></svg></button>' +
        '</div>';
      dialogFoot.hidden = true;
      return;
    }
    var result = calc();
    var list = result.rows.map(function (row) {
      var base = '原价 ' + money(row.baseLow) + '–' + money(row.baseHigh).replace('¥', '');
      return '' +
        '<div class="est-item">' +
          '<span class="est-order">' + String(row.order).padStart(2, '0') + '</span>' +
          '<div class="est-main"><strong>' + row.name + '</strong><small>' + base + '</small></div>' +
          '<div class="est-money"><strong class="num">' + money(row.low) + '–' + money(row.high).replace('¥', '') + '</strong><span class="est-tier ' + row.tier.cls + '">' + row.tier.label + '</span></div>' +
          '<button class="est-remove" type="button" data-remove="' + row.key + '" aria-label="移除 ' + row.name + '"><svg class="icon" aria-hidden="true"><use href="#i-close"/></svg></button>' +
        '</div>';
    }).join('');
    dialogBody.innerHTML = '<div class="est-list">' + list + '</div>' + summaryHTML(result) +
      '<p class="est-fine">以上仅试算已选场景的场景费与交付费，不含部署差异、阿里云服务器、服务等级加项及未列场景；最终范围与价格以正式报价单为准。</p>';
    dialogFoot.hidden = false;
  }

  function toggleScene(key) {
    var index = selected.indexOf(key);
    if (index === -1) selected.push(key); else selected.splice(index, 1);
    syncCards();
    syncBar();
    if (dialog.open) renderDialog();
  }

  sceneCards.forEach(function (card) {
    var btn = card.querySelector('.scene-add');
    btn.addEventListener('click', function () {
      toggleScene(card.getAttribute('data-key'));
    });
  });

  document.getElementById('estClear').addEventListener('click', function () {
    selected = [];
    syncCards();
    syncBar();
    if (dialog.open) renderDialog();
  });

  document.getElementById('estOpen').addEventListener('click', function () {
    renderDialog();
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    document.body.classList.add('no-scroll');
  });

  function closeDialog() {
    if (typeof dialog.close === 'function') dialog.close();
    else { dialog.removeAttribute('open'); dialog.dispatchEvent(new Event('close')); }
  }

  document.getElementById('dialogClose').addEventListener('click', closeDialog);
  dialog.addEventListener('close', function () {
    document.body.classList.remove('no-scroll');
  });
  dialog.addEventListener('click', function (e) {
    if (e.target === dialog) closeDialog();
  });
  dialogBody.addEventListener('click', function (e) {
    var remove = e.target.closest ? e.target.closest('[data-remove]') : null;
    if (remove) { toggleScene(remove.getAttribute('data-remove')); return; }
    if (e.target.closest && e.target.closest('[data-empty-close]')) {
      closeDialog();
      var scenes = document.getElementById('scenes');
      if (scenes) scenes.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
  });

  function plainSummary() {
    var result = calc();
    if (!result.rows.length) return '';
    var lines = ['晓年农化云平台 · 报价试算清单', ''];
    result.rows.forEach(function (row) {
      lines.push(row.order + '. ' + row.name + '：' + money(row.low) + '–' + money(row.high).replace('¥', '') + '（' + row.tier.label + '）');
    });
    lines.push('');
    lines.push('首年场景费参考（含多场景折扣）：' + money(result.totalLow) + '–' + money(result.totalHigh).replace('¥', ''));
    lines.push('次年维护费参考（标准档 20%）：' + money(result.maintainLow) + '–' + money(result.maintainHigh).replace('¥', '') + ' / 年');
    lines.push('说明：按加入顺序计多场景折扣（第二场景 85 折，第三场景起 75 折）；仅为场景费与交付费参考，不含部署差异、阿里云服务器及加项，最终以正式报价单为准。');
    return lines.join('\n');
  }

  function showToast(text) {
    toast.textContent = text;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 2400);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.top = '-1000px';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(area);
        if (ok) resolve(); else reject(new Error('copy failed'));
      } catch (err) { reject(err); }
    });
  }

  document.getElementById('estCopy').addEventListener('click', function () {
    var text = plainSummary();
    if (!text) return;
    copyText(text).then(function () {
      showToast('报价清单已复制到剪贴板');
    }).catch(function () {
      showToast('复制失败，请手动选择清单文字复制');
    });
  });

  /* ------------------------------------------------------------
     Print / PDF
     ------------------------------------------------------------ */
  Array.prototype.slice.call(document.querySelectorAll('[data-print]')).forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (dialog.open) closeDialog();
      window.setTimeout(function () {
        try { window.print(); }
        catch (err) { showToast('请使用浏览器菜单中的「打印」功能'); }
      }, 60);
    });
  });
  window.addEventListener('beforeprint', function () {
    if (dialog.open) closeDialog();
  });

  /* ------------------------------------------------------------
     Smooth anchor offset fallback (for browsers without scroll-padding)
     ------------------------------------------------------------ */
  document.documentElement.style.scrollPaddingTop = '0px';
  function anchorOffset() {
    return header.getBoundingClientRect().height + 18;
  }
  document.addEventListener('click', function (e) {
    var link = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!link) return;
    var hash = link.getAttribute('href');
    if (!hash || hash === '#') return;
    var target = document.querySelector(hash);
    if (!target) return;
    e.preventDefault();
    var top = target.getBoundingClientRect().top + window.scrollY - anchorOffset();
    window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' });
    if (history.replaceState) history.replaceState(null, '', hash);
  });

  // initial state
  activateTab('crm', false);
  syncCards();
})();
