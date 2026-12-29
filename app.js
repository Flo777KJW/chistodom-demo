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

  // Active nav section tracking
  const navLinks = Array.from(document.querySelectorAll(".nav a[href^='#']"));
  const trackedSections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  if (trackedSections.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = "#" + entry.target.id;
          navLinks.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === id));
        });
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
    );
    trackedSections.forEach((sec) => navObserver.observe(sec));
  }

  // Messenger buttons (Telegram / MAX)
  document.querySelectorAll("[data-messenger]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const type = btn.dataset.messenger;
      const url = type === "max" ? cfg.maxLink : cfg.telegramLink;
      const label = type === "max" ? "MAX" : "Telegram";
      if (url && /^https?:\/\//i.test(url)) {
        btn.href = url;
        btn.target = "_blank";
        btn.rel = "noopener noreferrer";
        return;
      }
      e.preventDefault();
      showToast(`Демо-режим: на вашем сайте эта кнопка сразу откроет чат с вами в ${label}.`);
    });
  });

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
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const counterEls = document.querySelectorAll("[data-count]");
  const counterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = Number(el.dataset.count);
        const suffix = el.dataset.suffix || "";
        const decimals = Number(el.dataset.decimals || 0);
        if (reduceMotion) {
          el.textContent =
            (decimals ? target.toFixed(decimals) : new Intl.NumberFormat("ru-RU").format(Math.round(target))) + suffix;
          counterObserver.unobserve(el);
          return;
        }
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
  const areaInput = document.getElementById("areaInput");
  const typeScopeEl = document.getElementById("typeScope");
  const priceEl = document.getElementById("calcPrice");
  const metaEl = document.getElementById("calcMeta");
  const stickyPriceEl = document.getElementById("stickyPrice");
  const stickyMetaEl = document.getElementById("stickyMeta");
  const stickyBar = document.getElementById("calcStickyBar");
  const floatingDock = document.getElementById("floatingDock");
  const calcSection = document.getElementById("calculator");
  const calcSummaryCard = document.getElementById("calcSummaryCard");
  const summaryList = document.getElementById("summaryList");
  const typeBtns = document.querySelectorAll(".seg-btn");
  const presetChips = document.querySelectorAll(".preset-chip");
  const extraInputs = document.querySelectorAll(".extra-chip input");

  const typeScopes = {
    regular: {
      title: "Состав поддерживающей уборки:",
      desc: "Пыль со всех доступных поверхностей, сухая и влажная уборка пола и плинтусов, зеркала, кухня снаружи, полная дезинфекция санузла и вынос мусора."
    },
    general: {
      title: "Состав генеральной уборки:",
      desc: "Всё из поддерживающей + мытье фасадов, дверей, батарей, светильников, обезжиривание кухонного фартука и вытяжки, удаление налета и водного камня в санузле, уборка труднодоступных мест."
    },
    renovation: {
      title: "Состав уборки после ремонта:",
      desc: "Удаление строительной пыли промышленным пылесосом Karcher со стен, потолков и пола, снятие следов краски, затирки, клея и скотча со всех поверхностей без царапин."
    }
  };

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

    if (areaInput && document.activeElement !== areaInput) areaInput.value = state.sqm;
    if (areaRange) areaRange.value = Math.min(180, Math.max(25, state.sqm));
    presetChips.forEach((chip) => {
      chip.classList.toggle("is-active", Number(chip.dataset.presetSqm) === state.sqm);
    });
    if (typeScopeEl && typeScopes[state.type]) {
      typeScopeEl.innerHTML = `<strong>${typeScopes[state.type].title}</strong>${typeScopes[state.type].desc}`;
    }
    animatePrice(total);
    if (metaEl) metaEl.textContent = `≈ ${hours} ч · ${cleaners} ${cleaners === 1 ? "клинер" : "клинера"} · оплата после приемки`;
    if (stickyPriceEl) stickyPriceEl.textContent = formatRub(total);
    if (stickyMetaEl) stickyMetaEl.textContent = `${state.typeLabel} · ${state.sqm} м² · ≈ ${hours} ч`;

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
  if (areaInput) {
    areaInput.addEventListener("input", (e) => {
      const val = Number(e.target.value);
      if (!Number.isNaN(val) && val >= 10 && val <= 500) {
        state.sqm = val;
        updateCalculator();
      }
    });
    areaInput.addEventListener("blur", () => {
      state.sqm = Math.min(250, Math.max(25, Number(areaInput.value) || 55));
      areaInput.value = state.sqm;
      updateCalculator();
    });
  }
  if (stickyBar && calcSection) {
    const calcObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          stickyBar.classList.toggle("is-visible", entry.isIntersecting);
          if (floatingDock && window.innerWidth <= 980) {
            floatingDock.classList.toggle("is-hidden", entry.isIntersecting);
          }
        });
      },
      { threshold: 0.15 }
    );
    calcObs.observe(calcSection);
  }

  presetChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      state.sqm = Number(chip.dataset.presetSqm || 55);
      updateCalculator();
    });
  });

  function highlightSummary() {
    if (!calcSummaryCard) return;
    calcSummaryCard.classList.remove("is-highlighted");
    void calcSummaryCard.offsetWidth;
    calcSummaryCard.classList.add("is-highlighted");
  }

  function applyFromPriceTable(opts) {
    if (opts.type) {
      const targetBtn = Array.from(typeBtns).find((b) => b.dataset.type === opts.type);
      if (targetBtn) {
        typeBtns.forEach((b) => b.classList.remove("is-active"));
        targetBtn.classList.add("is-active");
        state.type = targetBtn.dataset.type;
        state.typeLabel = targetBtn.dataset.label;
      }
    }
    if (opts.sqm) {
      state.sqm = Number(opts.sqm);
    }
    if (typeof opts.extraIndex === "number" && extraInputs[opts.extraIndex]) {
      extraInputs[opts.extraIndex].checked = true;
    }
    updateCalculator();
    if (calcSection) {
      calcSection.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(highlightSummary, 420);
    }
    if (opts.toast) showToast(opts.toast);
  }

  // Modern Price Table
  const priceData = {
    apartments: {
      columns: ["Формат помещения", "Поддерживающая", "Генеральная", "После ремонта", ""],
      rows: [
        {
          title: "Студия / 1-комн. квартира",
          desc: "До 40 м² · 1 клинер · 2.5–4 часа",
          cols: [
            { val: "от 3 900 ₽", sub: "110 ₽/м²" },
            { val: "от 7 350 ₽", sub: "210 ₽/м²", accent: true },
            { val: "от 10 150 ₽", sub: "290 ₽/м²" }
          ],
          action: "Рассчитать",
          apply: { type: "regular", sqm: 35, toast: "Подставили студию 35 м² в калькулятор." }
        },
        {
          title: "2-комнатная квартира",
          badge: "Чаще всего берут",
          featured: true,
          desc: "45–65 м² · 1–2 клинера · 3–5 часов",
          cols: [
            { val: "от 6 050 ₽", sub: "110 ₽/м²" },
            { val: "от 11 550 ₽", sub: "210 ₽/м²", accent: true },
            { val: "от 15 950 ₽", sub: "290 ₽/м²" }
          ],
          action: "Рассчитать",
          apply: { type: "general", sqm: 55, toast: "Подставили 2-комн. 55 м² (генеральная) в калькулятор." }
        },
        {
          title: "3-комнатная квартира",
          desc: "70–90 м² · 2 клинера · 4–6 часов",
          cols: [
            { val: "от 9 350 ₽", sub: "110 ₽/м²" },
            { val: "от 17 850 ₽", sub: "210 ₽/м²", accent: true },
            { val: "от 24 650 ₽", sub: "290 ₽/м²" }
          ],
          action: "Рассчитать",
          apply: { type: "general", sqm: 85, toast: "Подставили 3-комн. 85 м² в калькулятор." }
        },
        {
          title: "Коттедж / загородный дом",
          desc: "От 100 м² · бригада 2–3 клинера · техника Karcher",
          cols: [
            { val: "от 13 200 ₽", sub: "110 ₽/м²" },
            { val: "от 25 200 ₽", sub: "210 ₽/м²", accent: true },
            { val: "от 34 800 ₽", sub: "290 ₽/м²" }
          ],
          action: "Рассчитать",
          apply: { type: "general", sqm: 120, toast: "Подставили дом 120 м² в калькулятор." }
        }
      ]
    },
    renovation: {
      threeCol: true,
      columns: ["Объект после ремонта", "Что входит в работу", "Стоимость", ""],
      rows: [
        {
          title: "Студия или 1-комн. (до 40 м²)",
          desc: "Обеспыливание Karcher, удаление следов краски, затирки и скотча",
          cols: [
            { val: "от 10 150 ₽", sub: "290 ₽/м² · 4–5 часов", accent: true }
          ],
          action: "Выбрать",
          apply: { type: "renovation", sqm: 35, toast: "Выбрали уборку после ремонта (35 м²)." }
        },
        {
          title: "2-комнатная (50–65 м²)",
          badge: "Популярно",
          featured: true,
          desc: "Бригада 2 клинера, мойка плитки, сантехники, дверей и розеток",
          cols: [
            { val: "от 15 950 ₽", sub: "290 ₽/м² · 5–7 часов", accent: true }
          ],
          action: "Выбрать",
          apply: { type: "renovation", sqm: 55, toast: "Выбрали уборку после ремонта (55 м²)." }
        },
        {
          title: "3-комнатная (70–95 м²)",
          desc: "Полное удаление строительной пыли со стен, потолков и ниш",
          cols: [
            { val: "от 24 650 ₽", sub: "290 ₽/м² · 6–8 часов", accent: true }
          ],
          action: "Выбрать",
          apply: { type: "renovation", sqm: 85, toast: "Выбрали уборку после ремонта (85 м²)." }
        },
        {
          title: "Дом или коммерческое помещение",
          desc: "Индивидуальный расчет от 100 м², выезд с парогенератором",
          cols: [
            { val: "от 34 800 ₽", sub: "290 ₽/м² · бригада от 3 чел.", accent: true }
          ],
          action: "Выбрать",
          apply: { type: "renovation", sqm: 120, toast: "Выбрали уборку после ремонта (120 м²)." }
        }
      ]
    },
    extras: {
      threeCol: true,
      columns: ["Дополнительная услуга", "Объем и состав", "Цена", ""],
      rows: [
        {
          title: "Мытье окон с двух сторон",
          badge: "Хит сезона",
          featured: true,
          desc: "Стекла, рамы, откосы и подоконники без разводов (до 3 створок)",
          cols: [{ val: "1 400 ₽", sub: "за комплект", accent: true }],
          action: "Добавить",
          apply: { extraIndex: 2, toast: "Добавили «Мытье окон» в калькулятор." }
        },
        {
          title: "Мытье духовки внутри",
          desc: "Удаление нагара, жира с решеток, противней и стекла",
          cols: [{ val: "900 ₽", sub: "1 шт", accent: true }],
          action: "Добавить",
          apply: { extraIndex: 0, toast: "Добавили «Духовка внутри» в калькулятор." }
        },
        {
          title: "Мытье холодильника внутри",
          desc: "Полки, ящики, уплотнители и устранение запахов",
          cols: [{ val: "800 ₽", sub: "1 шт", accent: true }],
          action: "Добавить",
          apply: { extraIndex: 1, toast: "Добавили «Холодильник внутри» в калькулятор." }
        },
        {
          title: "Уборка балкона / лоджии",
          desc: "Обеспыливание, мытье пола, перил и доступных поверхностей (до 6 м²)",
          cols: [{ val: "1 200 ₽", sub: "1 балкон", accent: true }],
          action: "Добавить",
          apply: { extraIndex: 3, toast: "Добавили «Уборка балкона» в калькулятор." }
        },
        {
          title: "Химчистка дивана (2–3 места)",
          desc: "Экстракторная чистка обивки от пятен и запахов на дому",
          cols: [{ val: "2 500 ₽", sub: "за диван", accent: true }],
          action: "Добавить",
          apply: { extraIndex: 4, toast: "Добавили «Химчистка дивана» в калькулятор." }
        },
        {
          title: "Глажка белья",
          desc: "Аккуратная глажка одежды и постельного белья",
          cols: [{ val: "700 ₽", sub: "1 час", accent: true }],
          action: "Добавить",
          apply: { extraIndex: 5, toast: "Добавили «Глажка белья» в калькулятор." }
        }
      ]
    }
  };

  const priceTableEl = document.getElementById("priceTable");
  const priceTabs = document.querySelectorAll(".price-tab");

  function renderPriceTable(tabKey) {
    if (!priceTableEl || !priceData[tabKey]) return;
    const data = priceData[tabKey];
    const rowClass = data.threeCol ? "price-row price-row--3col" : "price-row";

    const headHtml = data.threeCol
      ? `<div class="${rowClass} price-row--head" role="row">
          <div>${data.columns[0]}</div>
          <div>${data.columns[1]}</div>
          <div>${data.columns[2]}</div>
          <div></div>
        </div>`
      : `<div class="${rowClass} price-row--head" role="row">
          <div>${data.columns[0]}</div>
          <div>${data.columns[1]}</div>
          <div>${data.columns[2]}</div>
          <div>${data.columns[3]}</div>
          <div></div>
        </div>`;

    const rowsHtml = data.rows
      .map((row, idx) => {
        const badgeHtml = row.badge ? `<span class="price-badge">${row.badge}</span>` : "";
        const featuredCls = row.featured ? " price-row--featured" : "";
        const colsHtml = data.threeCol
          ? `<div class="price-cell">
               <span class="price-cell__mobile-label">${data.columns[1]}</span>
               <span class="price-sub" style="font-size:13px;color:var(--ink-muted);">${row.desc}</span>
             </div>
             <div class="price-cell">
               <span class="price-cell__mobile-label">${data.columns[2]}</span>
               <span class="price-val${row.cols[0].accent ? " price-val--accent" : ""}">${row.cols[0].val}</span>
               <span class="price-sub">${row.cols[0].sub}</span>
             </div>`
          : row.cols
              .map(
                (col, cIdx) => `
              <div class="price-cell">
                <span class="price-cell__mobile-label">${data.columns[cIdx + 1]}</span>
                <span class="price-val${col.accent ? " price-val--accent" : ""}">${col.val}</span>
                <span class="price-sub">${col.sub}</span>
              </div>`
              )
              .join("");

        return `<div class="${rowClass}${featuredCls}" role="row" style="animation-delay:${idx * 55}ms">
          <div class="price-service">
            <div class="price-service__top">
              <strong>${row.title}</strong>
              ${badgeHtml}
            </div>
            ${data.threeCol ? "" : `<p>${row.desc}</p>`}
          </div>
          ${colsHtml}
          <button type="button" class="price-action" data-price-row="${idx}">${row.action}</button>
        </div>`;
      })
      .join("");

    priceTableEl.innerHTML = headHtml + rowsHtml;

    priceTableEl.querySelectorAll("[data-price-row]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const row = data.rows[Number(btn.dataset.priceRow)];
        if (row && row.apply) applyFromPriceTable(row.apply);
      });
    });
  }

  priceTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      priceTabs.forEach((t) => {
        t.classList.remove("is-active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("is-active");
      tab.setAttribute("aria-selected", "true");
      renderPriceTable(tab.dataset.priceTab);
    });
  });
  renderPriceTable("apartments");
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

  const tabBtns = document.querySelectorAll("#checklist .tab");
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

  // Photo / video picker in order form
  const photoInput = document.getElementById("orderPhotos");
  const fileDrop = document.getElementById("fileDrop");
  const fileDropTitle = document.getElementById("fileDropTitle");
  const fileDropHint = document.getElementById("fileDropHint");

  function resetPhotoPicker() {
    if (fileDrop) fileDrop.classList.remove("has-files");
    if (fileDropTitle) fileDropTitle.textContent = "Прикрепить фото или видео (необязательно)";
    if (fileDropHint) fileDropHint.textContent = "Для точной оценки сложных загрязнений · до 3 файлов";
  }

  if (photoInput) {
    photoInput.addEventListener("change", () => {
      const files = Array.from(photoInput.files || []).slice(0, 3);
      if (!files.length) {
        resetPhotoPicker();
        return;
      }
      if (fileDrop) fileDrop.classList.add("has-files");
      if (fileDropTitle) {
        fileDropTitle.textContent =
          files.length === 1 ? `Выбран файл: ${files[0].name}` : `Выбрано файлов: ${files.length}`;
      }
      if (fileDropHint) {
        fileDropHint.textContent = files.map((f) => f.name).join(", ");
      }
    });
  }

  // Order form (Telegram Bot API ready + demo fallback)
  const form = document.getElementById("orderForm");
  if (form) {
    const nameErr = document.getElementById("nameError");
    const phoneErr = document.getElementById("phoneError");

    function clearFieldError(input, errEl) {
      input.classList.remove("is-invalid");
      if (errEl) errEl.textContent = "";
    }

    form.name.addEventListener("input", () => clearFieldError(form.name, nameErr));
    form.phone.addEventListener("input", () => clearFieldError(form.phone, phoneErr));

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = form.name.value.trim();
      const phone = form.phone.value.trim();
      const calcInfo = form.calcSummary.value.trim();
      const digits = phone.replace(/\D/g, "");

      let valid = true;
      if (name.length < 2) {
        form.name.classList.add("is-invalid");
        if (nameErr) nameErr.textContent = "Укажите имя (минимум 2 буквы).";
        valid = false;
      }
      if (digits.length < 10) {
        form.phone.classList.add("is-invalid");
        if (phoneErr) phoneErr.textContent = "Введите корректный номер, например +7 (999) 123-45-67.";
        valid = false;
      }
      if (!valid) {
        const firstInvalid = form.querySelector(".is-invalid");
        if (firstInvalid) {
          const targetEl = firstInvalid.closest(".field") || firstInvalid;
          const headerWrap = document.querySelector(".header-wrap");
          const offset = (headerWrap ? headerWrap.offsetHeight : 76) + 24;
          const top = targetEl.getBoundingClientRect().top + window.scrollY - offset;
          window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
          firstInvalid.focus({ preventScroll: true });
        }
        return;
      }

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
          showToast("Демо-режим: так срабатывает форма заявки. На вашем сайте заявки будут приходить в Telegram, MAX или на почту.");
        }
        form.reset();
        resetPhotoPicker();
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
