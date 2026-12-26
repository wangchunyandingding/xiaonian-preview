(function () {
  "use strict";

  var EMAIL = "business@xiaonian.ai";
  var live = document.getElementById("ct-live");

  function announce(text) {
    if (live) live.textContent = text;
  }

  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
    document.body.removeChild(area);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  /* 复制地址 */
  var copyButtons = document.querySelectorAll("[data-copy]");
  Array.prototype.forEach.call(copyButtons, function (btn) {
    var label = btn.querySelector(".ct-copy-label");
    var original = label ? label.textContent : btn.textContent;
    var timer = null;
    btn.addEventListener("click", function () {
      copyText(btn.getAttribute("data-copy")).then(function (ok) {
        if (label) label.textContent = ok ? "已复制" : "复制失败";
        else btn.textContent = ok ? "已复制" : "复制失败";
        announce(ok ? "地址已复制" : "复制失败，请手动选择地址复制");
        if (timer) clearTimeout(timer);
        timer = setTimeout(function () {
          if (label) label.textContent = original;
          else btn.textContent = original;
        }, 1800);
      });
    });
  });

  var form = document.getElementById("ct-form");
  if (!form) return;

  var chips = Array.prototype.slice.call(form.querySelectorAll(".ct-chip"));
  var dirField = document.getElementById("ct-dir-field");
  var dirErr = document.getElementById("ct-dir-err");
  var msg = document.getElementById("ct-message");
  var msgErr = document.getElementById("ct-msg-err");
  var company = document.getElementById("ct-company");
  var name = document.getElementById("ct-name");
  var contact = document.getElementById("ct-contact");
  var result = document.getElementById("ct-result");
  var resultSummary = document.getElementById("ct-result-summary");
  var mailtoLink = document.getElementById("ct-mailto");
  var copyBtn = document.getElementById("ct-copy");
  var preview = document.getElementById("ct-preview");
  var details = form.querySelector(".ct-details");
  var composed = "";
  var copyTimer = null;

  function selectedDirs() {
    return chips
      .filter(function (chip) { return chip.getAttribute("aria-pressed") === "true"; })
      .map(function (chip) { return chip.getAttribute("data-dir"); });
  }

  function markInvalid(field, on) {
    if (field) field.classList.toggle("is-invalid", on);
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var on = chip.getAttribute("aria-pressed") === "true";
      chip.setAttribute("aria-pressed", on ? "false" : "true");
      if (!on) {
        dirErr.hidden = true;
        markInvalid(dirField, false);
      }
    });
  });

  msg.addEventListener("input", function () {
    if (msg.value.trim()) {
      msgErr.hidden = true;
      markInvalid(msg.closest(".ct-field"), false);
    }
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var dirs = selectedDirs();
    var message = msg.value.trim();
    var dirOk = dirs.length > 0;
    var msgOk = message.length > 0;
    dirErr.hidden = dirOk;
    msgErr.hidden = msgOk;
    markInvalid(dirField, !dirOk);
    markInvalid(msg.closest(".ct-field"), !msgOk);
    if (!dirOk || !msgOk) {
      result.hidden = true;
      if (!dirOk) chips[0].focus();
      else msg.focus();
      announce(!dirOk ? "请至少选择一个关注方向。" : "请用一两句话说明您的需求。");
      return;
    }

    var companyValue = company.value.trim();
    var nameValue = name.value.trim();
    var contactValue = contact.value.trim();
    var subject = "[官网咨询] " + dirs.join("、") + (companyValue ? " - " + companyValue : "");
    var lines = [
      "您好，晓年科技：",
      "",
      "我通过官网「联系我们」页面，整理了以下需求：",
      "",
      "关注方向：" + dirs.join("、")
    ];
    if (companyValue) lines.push("企业名称：" + companyValue);
    if (nameValue) lines.push("联系人：" + nameValue);
    if (contactValue) lines.push("联系方式：" + contactValue);
    lines.push("", "需求说明：", message);
    lines.push("", "—— 本邮件由晓年科技官网「联系我们」页面整理，请直接回复此邮件。");
    var body = lines.join("\n");
    var href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);

    mailtoLink.setAttribute("href", href);
    resultSummary.textContent = "主题：" + subject;
    preview.textContent = "收件人：" + EMAIL + "\n主题：" + subject + "\n\n" + body;
    composed = preview.textContent;
    if (details) details.open = false;
    result.hidden = false;
    copyBtn.textContent = "复制邮件内容";
    announce("邮件内容已生成，可选择在邮件客户端中打开，或复制邮件内容。");
  });

  form.addEventListener("reset", function () {
    window.setTimeout(function () {
      chips.forEach(function (chip) { chip.setAttribute("aria-pressed", "false"); });
      dirErr.hidden = true;
      msgErr.hidden = true;
      markInvalid(dirField, false);
      markInvalid(msg.closest(".ct-field"), false);
      result.hidden = true;
      composed = "";
      preview.textContent = "";
      mailtoLink.setAttribute("href", "mailto:" + EMAIL);
      copyBtn.textContent = "复制邮件内容";
      announce("表单已清空，可以重新填写。");
    }, 0);
  });

  copyBtn.addEventListener("click", function () {
    if (!composed) return;
    copyText(composed).then(function (ok) {
      copyBtn.textContent = ok ? "已复制" : "复制失败";
      announce(ok ? "邮件内容已复制，可直接粘贴发送。" : "复制失败，请展开查看邮件内容后手动复制。");
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(function () { copyBtn.textContent = "复制邮件内容"; }, 1800);
    });
  });
})();
