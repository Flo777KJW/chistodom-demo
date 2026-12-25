(function () {
  const cfg = window.SITE_CONFIG || {};

  // Dynamic brand & phone from config.js
  document.querySelectorAll("[data-brand]").forEach((el) => {
    el.textContent = cfg.brandName || "ЧистоДом";
  });
  document.querySelectorAll("[data-phone]").forEach((el) => {
    el.textContent = cfg.phoneDisplay || "+7 (495) 000-12-34";
    if (el.tagName === "A") el.href = cfg.phoneHref || "tel:+74950001234";
  });

  // Scroll progress bar & header elevation
  const progressBar = document.getElementById("scrollProgress");
  const header = document.getElementById("header");
  function onScroll() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar && docHeight > 0) {
      progressBar.style.width = `${Math.min(100, (scrollTop / docHeight) * 100)}%`;
    }
    if (header) header.classList.toggle("is-scrolled", scrollTop > 20);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Mobile nav
  const burger = document.getElementById("burger");
  const nav = document.getElementById("nav");
  if (burger && nav) {
    burger.addEventListener("click", () => nav.classList.toggle("is-open"));
    nav.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => nav.classList.remove("is-open"))
    );
  }

  // Scroll Reveal with stagger
  const revealEls = document.querySelectorAll(".reveal");
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const delay = Number(entry.target.dataset.delay || 0);
          entry.target.style.transitionDelay = `${delay}ms`;
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  revealEls.forEach((el) => revealObserver.observe(el));

  // Animated stat counters
  const counterEls = document.querySelectorAll("[data-count]");
  const counterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = Number(el.dataset.count);
        const suffix = el.dataset.suffix || "";
        const decimals = Number(el.dataset.decimals || 0);
        const duration = 900;
        const start = performance.now();
        function step(now) {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          const val = target * eased;
          el.textContent =
            (decimals ? val.toFixed(decimals) : new Intl.NumberFormat("ru-RU").format(Math.round(val))) + suffix;
          if (t < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
        counterObserver.unobserve(el);
      });
    },
    { threshold: 0.4 }
  );
  counterEls.forEach((el) => counterObserver.observe(el));

  // Calculator with smooth animated price tween
  const state = { type: "regular", typeLabel: "Поддерживающая", sqm: 55 };
  let displayedPrice = 6050;
  let priceAnimFrame = null;

  const areaRange = document.getElementById("areaRange");
  const areaValue = document.getElementById("areaValue");
  const priceEl = document.getElementById("calcPrice");
  const metaEl = document.getElementById("calcMeta");
  const summaryList = document.getElementById("summaryList");
  const typeBtns = document.querySelectorAll(".seg-btn");
  const extraInputs = document.querySelectorAll(".extra-chip input");

  function formatRub(n) {
    return new Intl.NumberFormat("ru-RU").format(Math.round(n)) + " ₽";
  }

  function animatePrice(targetPrice) {
    if (!priceEl) return;
    if (priceAnimFrame) cancelAnimationFrame(priceAnimFrame);
    const from = displayedPrice;
    const start = performance.now();
    const duration = 260;
    function tick(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      displayedPrice = from + (targetPrice - from) * eased;
      priceEl.textContent = formatRub(displayedPrice);
      if (t < 1) {
        priceAnimFrame = requestAnimationFrame(tick);
      } else {
        displayedPrice = targetPrice;
        priceEl.textContent = formatRub(targetPrice);
      }
    }
    priceAnimFrame = requestAnimationFrame(tick);
  }

  function getSelectedExtras() {
    const items = [];
    extraInputs.forEach((inp) => {
      if (inp.checked) items.push({ name: inp.dataset.name, price: Number(inp.value || 0) });
    });
    return items;
  }

  function updateCalculator() {
    const rates = cfg.ratesPerSqm || { regular: 110, general: 210, renovation: 290 };
    const base = Math.max(cfg.minOrder || 3900, state.sqm * (rates[state.type] || 110));
    const extras = getSelectedExtras();
    const total = base + extras.reduce((s, e) => s + e.price, 0);

    const hours = Math.max(
      2.5,
      Math.round(((state.sqm / 22) * (state.type === "regular" ? 1 : state.type === "general" ? 1.7 : 2.2) + extras.length * 0.4) * 2) / 2
    );
    const cleaners = total > 9500 ? 2 : 1;

    if (areaValue) areaValue.textContent = `${state.sqm} м²`;
    animatePrice(total);
    if (metaEl) metaEl.textContent = `≈ ${hours} ч · ${cleaners} ${cleaners === 1 ? "клинер" : "клинера"} · оплата после приемки`;

    if (summaryList) {
      const lines = [
        `Уборка: ${state.typeLabel} (${state.sqm} м²)`,
        "Эко-химия Kiehl и техника Karcher включены",
        ...extras.map((e) => `+ ${e.name} (${formatRub(e.price)})`)
      ];
      summaryList.innerHTML = lines.map((l) => `<li>✓ ${l}</li>`).join("");
    }

    const hiddenCalc = document.getElementById("calcSummaryInput");
    if (hiddenCalc) {
      const extraText = extras.length ? ", допы: " + extras.map((e) => e.name).join(", ") : "";
      hiddenCalc.value = `${state.typeLabel}, ${state.sqm} м²${extraText} — ${formatRub(total)}`;
    }
  }

  typeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      typeBtns.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      state.type = btn.dataset.type;
      state.typeLabel = btn.dataset.label;
      updateCalculator();
    });
  });

  if (areaRange) {
    areaRange.addEventListener("input", (e) => {
      state.sqm = Number(e.target.value);
      updateCalculator();
    });
  }
  extraInputs.forEach((inp) => inp.addEventListener("change", updateCalculator));
  updateCalculator();

  // Checklist tabs
  const checklists = {
    rooms: [
      "Сухая и влажная уборка пола, плинтусов и труднодоступных углов",
      "Удаление пыли с мебели, подоконников, светильников и розеток",
      "Полировка зеркал, стекол и дверных ручек без разводов",
      "Пылесосим ковры и мягкую мебель профессиональной насадкой",
      "Аккуратно складываем вещи и заправляем кровати",
      "Выносим мусор и меняем пакеты в корзинах"
    ],
    kitchen: [
      "Обезжиривание фартука, столешницы и варочной панели",
      "Чистка раковины и смесителя от налета до зеркального блеска",
      "Протирка фасадов кухни и внешней поверхности всей техники",
      "Мытье вытяжки и микроволновки снаружи",
      "Влажная уборка пола и плинтусов",
      "Вынос мусора и дезинфекция зоны под раковиной"
    ],
    bath: [
      "Удаление известкового налета и водного камня со стекла и хрома",
      "Глубокая дезинфекция унитаза, ванны, душевой и раковины",
      "Полировка зеркал и хромированных смесителей без разводов",
      "Мытье плитки в зоне брызг и полотенцесушителя",
      "Протирка полок, шкафчиков и стиральной машины",
      "Влажная уборка пола безопасным антисептиком"
    ],
    hall: [
      "Очистка входной двери, ручек, домофона и выключателей",
      "Полировка зеркал и фасадов шкафов в прихожей",
      "Аккуратная расстановка обуви и мытье коврика",
      "Тщательное мытье пола и плинтусов"
    ]
  };

  const tabBtns = document.querySelectorAll(".tab");
  const checklistContainer = document.getElementById("checklistGrid");

  function renderChecklist(key) {
    if (!checklistContainer) return;
    const items = checklists[key] || checklists.rooms;
    checklistContainer.innerHTML = items
      .map(
        (text, i) =>
          `<div class="check-item" style="animation-delay:${i * 45}ms"><span class="check-icon">✓</span><span>${text}</span></div>`
      )
      .join("");
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabBtns.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      renderChecklist(btn.dataset.tab);
    });
  });
  renderChecklist("rooms");

  // Smooth FAQ Accordion
  document.querySelectorAll(".faq-trigger").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      const wasOpen = item.classList.contains("is-open");
      document.querySelectorAll(".faq-item").forEach((i) => i.classList.remove("is-open"));
      if (!wasOpen) item.classList.add("is-open");
    });
  });

  // Toast
  const toast = document.getElementById("toast");
  let toastTimer;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 5000);
  }

  // Order form (Telegram Bot API ready + demo fallback)
  const form = document.getElementById("orderForm");
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = form.name.value.trim();
      const phone = form.phone.value.trim();
      const calcInfo = form.calcSummary.value.trim();
      if (!phone) return;

      const text = [
        `🧹 Новая заявка (${cfg.brandName || "ЧистоДом"})`,
        `Имя: ${name || "Не указано"}`,
        `Телефон: ${phone}`,
        `Расчет: ${calcInfo || "Без калькулятора"}`
      ].join("\n");

      const btn = form.querySelector("button[type='submit']");
      const oldText = btn.textContent;
      btn.disabled = true;
      btn.textContent = "Отправляем...";

      try {
        if (cfg.telegramBotToken && cfg.telegramChatId) {
          const res = await fetch(`https://api.telegram.org/bot${cfg.telegramBotToken}/sendMessage`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chat_id: cfg.telegramChatId, text })
          });
          if (!res.ok) throw new Error("Telegram API error");
          showToast("Заявка отправлена! Перезвоним в течение 10 минут.");
        } else {
          showToast("Демо-режим: заявка принята! Подключите telegramBotToken в config.js для отправки в Telegram.");
        }
        form.reset();
        updateCalculator();
      } catch (err) {
        showToast("Не удалось отправить. Позвоните нам по телефону в шапке.");
      } finally {
        btn.disabled = false;
        btn.textContent = oldText;
      }
    });
  }
})();
