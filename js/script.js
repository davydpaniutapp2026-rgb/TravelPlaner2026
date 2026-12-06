const CURRENCY_RATES = {
  EUR: { rate: 1, symbol: "€" },
  USD: { rate: 1.08, symbol: "$" },
  UAH: { rate: 45, symbol: "₴" },
};

const STORAGE_KEY = "travelPlannerState";
const FAVORITES_KEY = "travelPlannerFavorites";

const TYPE_LABELS = { culture: "Культура", active: "Активний", food: "Гастрономія" };
const TICKET_ICON =
  '<svg class="badge-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 10V6a2 2 0 0 0-2-2H4c-1.1 0-1.99.9-1.99 2v4c1.1 0 1.99.9 1.99 2s-.89 2-2 2v4c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2v-4c-1.1 0-2-.9-2-2s.9-2 2-2z"/></svg>';
const STAR_ICON =
  '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';

function plural(n, forms) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return forms[0];
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return forms[1];
  return forms[2];
}

// Скільки місць було в плані (так само, як у submit: до days*2 місць обраних типів)
function countPlanPlaces(plan) {
  const data = window.TRAVEL_DATA;
  const r = plan.result && typeof plan.result === "object" ? plan.result : {};
  const city = data && data.cities && data.cities[plan.city];
  if (!city || !Array.isArray(r.types)) return 0;
  const matching = city.places.filter((p) => r.types.includes(p.type)).length;
  return Math.min(matching, Number(plan.days) * 2);
}

document.addEventListener("DOMContentLoaded", () => {
  const citySelect = document.getElementById("citySelect");
  const daysSelect = document.getElementById("daysSelect");
  const budgetInput = document.getElementById("budgetInput");
  const peopleSelect = document.getElementById("peopleSelect");
  const levelSelect = document.getElementById("levelSelect");
  const currencySelect = document.getElementById("currencySelect");
  const typeCheckboxes = document.querySelectorAll('input[name="vacationType"]');
  const submitBtn = document.querySelector(".btn-submit");
  const tripForm = document.getElementById("tripForm");
  const resultSection = document.getElementById("resultSection");

  const data = window.TRAVEL_DATA;
  if (!data || !data.cities) return;

  Object.entries(data.cities).forEach(([cityName, cityInfo]) => {
    const option = document.createElement("option");
    option.value = cityName;
    option.textContent = cityName;
    citySelect.appendChild(option);
  });

  function updateSubmitState() {
    const anyChecked = Array.from(typeCheckboxes).some((cb) => cb.checked);
    submitBtn.disabled = !anyChecked;
    submitBtn.style.opacity = anyChecked ? "1" : "0.55";
    submitBtn.style.cursor = anyChecked ? "pointer" : "not-allowed";
  }

  function saveFormState() {
    try {
      const state = {
        city: citySelect.value,
        days: daysSelect.value,
        budget: budgetInput.value,
        people: peopleSelect.value,
        level: levelSelect.value,
        currency: currencySelect.value,
        types: Array.from(typeCheckboxes)
          .filter((cb) => cb.checked)
          .map((cb) => cb.value),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("Не вдалося зберегти стан у localStorage:", e);
    }
  }

  function loadFormState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const state = JSON.parse(raw);
      if (state.city && data.cities[state.city]) citySelect.value = state.city;
      if (state.days) daysSelect.value = state.days;
      if (state.budget) budgetInput.value = state.budget;
      if (state.people) peopleSelect.value = state.people;
      if (state.level) levelSelect.value = state.level;
      if (state.currency && CURRENCY_RATES[state.currency]) currencySelect.value = state.currency;
      if (Array.isArray(state.types)) {
        typeCheckboxes.forEach((cb) => {
          cb.checked = state.types.includes(cb.value);
        });
      }
    } catch (e) {
      console.warn("Пошкоджені дані в localStorage, очищення:", e);
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  function getFavorites() {
    try {
      const favs = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
      return Array.isArray(favs) ? favs : [];
    } catch {
      return [];
    }
  }

  function toggleFavorite(placeName) {
    const favs = getFavorites();
    const idx = favs.indexOf(placeName);
    if (idx === -1) favs.push(placeName);
    else favs.splice(idx, 1);
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favs));
    } catch (e) {
      console.warn("Не вдалося зберегти улюблені місця:", e);
    }
  }

  function formatMoney(amountEur, currencyCode) {
    const { rate, symbol } = CURRENCY_RATES[currencyCode] || CURRENCY_RATES.EUR;
    const converted = Math.round(amountEur * rate * 100) / 100;
    return `${converted} ${symbol}`;
  }

  loadFormState();
  updateSubmitState();

  let currentPlan = null;
  const savePlanBtn = document.getElementById("savePlanBtn");
  const saveStatus = document.getElementById("saveStatus");

  savePlanBtn.addEventListener("click", () => {
    if (!currentPlan || typeof window.savePlan !== "function") return;
    const saved = window.savePlan({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      city: currentPlan.city,
      days: currentPlan.days,
      budget: currentPlan.budget,
      result: currentPlan,
    });
    saveStatus.textContent = saved ? "План збережено" : "Не вдалося зберегти план";
    if (saved) renderSavedPlans();
  });

  [citySelect, daysSelect, budgetInput, peopleSelect, levelSelect, currencySelect].forEach((el) => {
    el.addEventListener("change", saveFormState);
    el.addEventListener("input", saveFormState);
  });

  typeCheckboxes.forEach((cb) => {
    cb.addEventListener("change", () => {
      updateSubmitState();
      saveFormState();
    });
  });

  tripForm.addEventListener("submit", (e) => {
    e.preventDefault();

    if (typeof window.validateInput === "function") {
      const validation = window.validateInput();
      if (!validation.valid) {
        validation.firstInvalid.focus();
        return;
      }
    }

    const city = citySelect.value;
    const days = Number(daysSelect.value);
    const people = Number(peopleSelect.value);
    const level = levelSelect.value || "economy";
    const currency = currencySelect.value || "EUR";
    const rawBudget = Number(budgetInput.value);
    const selectedTypes = Array.from(typeCheckboxes)
      .filter((cb) => cb.checked)
      .map((cb) => cb.value);

    if (!city || !days || !people || selectedTypes.length === 0 || rawBudget < 1) {
      return;
    }

    const { rate } = CURRENCY_RATES[currency] || CURRENCY_RATES.EUR;
    const budgetInEur = rawBudget / rate;

    const cityInfo = data.cities[city];
    const matchingPlaces = cityInfo.places
      .filter((p) => selectedTypes.includes(p.type))
      .sort((a, b) => b.rating - a.rating);

    const maxPlaces = Math.min(matchingPlaces.length, days * 2);
    const chosenPlaces = matchingPlaces.slice(0, maxPlaces);
    const selectedPlaceNames = chosenPlaces.map((p) => p.name);

    const calc = window.calculateCost({
      city,
      days,
      people,
      level,
      selectedPlaces: selectedPlaceNames,
      budget: budgetInEur,
    });

    const both = window.calculateBothLevels({
      city,
      days,
      people,
      selectedPlaces: selectedPlaceNames,
      budget: budgetInEur,
    });
    const levelNames = { economy: "Економ", comfort: "Комфорт" };

    document.getElementById("levelCompare").innerHTML = Object.entries(both)
      .map(
        ([key, r]) => `
      <div class="level-col ${key === level ? "selected" : ""}">
        <h3>${levelNames[key]}</h3>
        <p>Разом: <strong>${formatMoney(r.total, currency)}</strong></p>
        <p class="status ${r.enough ? "ok" : "bad"}">
          ${r.enough ? "Вкладаєтесь, залишок" : "Перевищено на"}: ${formatMoney(r.difference, currency)}
        </p>
      </div>`
      )
      .join("");

    const [baseStay, baseFood, baseTransport] = data.base[level];
    const mult = cityInfo.coef * days * people;
    const stayCostEur = baseStay * mult;
    const foodCostEur = baseFood * mult;
    const transportCostEur = baseTransport * mult;

    document.getElementById("accommodationCost").textContent = formatMoney(stayCostEur, currency);
    document.getElementById("foodCost").textContent = formatMoney(foodCostEur, currency);
    document.getElementById("transportCost").textContent = formatMoney(transportCostEur, currency);
    document.getElementById("ticketsCost").textContent = formatMoney(calc.placesCost, currency);
    document.getElementById("totalCost").textContent = formatMoney(calc.total, currency);

    const balanceBar = document.getElementById("balanceBar");
    const balanceLabel = document.getElementById("balanceLabel");
    const remainingBudget = document.getElementById("remainingBudget");
    if (calc.enough) {
      balanceBar.classList.remove("deficit");
      balanceLabel.textContent = "Залишок бюджету:";
      remainingBudget.textContent = formatMoney(calc.difference, currency);
    } else {
      balanceBar.classList.add("deficit");
      balanceLabel.textContent = "Нестача бюджету:";
      remainingBudget.textContent = `-${formatMoney(calc.difference, currency)}`;
    }

    const itineraryList = document.getElementById("itineraryList");
    itineraryList.innerHTML = "";
    const favorites = getFavorites();
    const priceKey = level === "comfort" ? "price_comf" : "price_econ";

    for (let day = 1; day <= days; day++) {
      const p1 = chosenPlaces[(day - 1) * 2];
      const p2 = chosenPlaces[(day - 1) * 2 + 1];
      const dayPlaces = [p1, p2].filter(Boolean);

      const dayCard = document.createElement("div");
      dayCard.className = "day-card";

      const placesHtml =
        dayPlaces.length > 0
          ? `<ul>${dayPlaces
              .map((p) => `<li>${p.name} <small>(${TYPE_LABELS[p.type] || p.type})</small></li>`)
              .join("")}</ul>`
          : "<p>Вільний день для прогулянок містом</p>";

      const pricesHtml =
        dayPlaces.length > 0
          ? dayPlaces
              .map(
                (p) =>
                  `<span class="price-badge">${TICKET_ICON}${p[priceKey] === 0 ? "Безкоштовно" : formatMoney(p[priceKey] * people, currency)}</span>`
              )
              .join("")
          : `<span class="price-badge">${TICKET_ICON}0 ${CURRENCY_RATES[currency].symbol}</span>`;

      const dayRating =
        dayPlaces.length > 0
          ? (Math.round((dayPlaces.reduce((sum, p) => sum + p.rating, 0) / dayPlaces.length) * 10 + 1e-9) / 10).toFixed(1)
          : "";

      const thumbSrc =
        dayPlaces[0] && window.TravelImages ? window.TravelImages.placeImage(city, dayPlaces[0]) : "";
      const thumbHtml = thumbSrc ? `<img src="${thumbSrc}" alt="" onerror="this.remove()">` : "";

      const primaryName = dayPlaces[0] ? dayPlaces[0].name : `${city} — День ${day}`;
      const isFav = favorites.includes(primaryName);

      dayCard.innerHTML = `
        <div class="day-thumb" aria-hidden="true">${thumbHtml}</div>
        <div class="day-body">
          <span class="day-badge">День ${day}</span>
          ${placesHtml}
        </div>
        <div class="day-right">
          ${pricesHtml}
          <button type="button" class="star-btn ${isFav ? "active" : ""}" title="Додати в улюблене" aria-label="Улюблене">
            ${STAR_ICON}${dayRating ? `<span>${dayRating}</span>` : ""}
          </button>
        </div>
      `;

      const starBtn = dayCard.querySelector(".star-btn");
      starBtn.addEventListener("click", () => {
        toggleFavorite(primaryName);
        starBtn.classList.toggle("active");
      });

      itineraryList.appendChild(dayCard);
    }

    currentPlan = {
      city,
      days,
      people,
      level,
      currency,
      budget: rawBudget,
      types: selectedTypes,
      total: calc.total,
      enough: calc.enough,
      difference: calc.difference,
    };
    saveStatus.textContent = "";

    resultSection.classList.remove("hidden");
    resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

function renderSavedPlans() {
  const list = document.getElementById("savedPlansList");
  if (!list) return;
  list.innerHTML = "";

  let plans = [];
  try {
    plans = typeof window.loadPlans === "function" ? window.loadPlans() : [];
  } catch (e) {
    console.warn("Не вдалося отримати збережені плани:", e);
  }

  if (!Array.isArray(plans) || plans.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-plans";
    empty.textContent = "Збережених планів поки немає";
    list.appendChild(empty);
    return;
  }

  plans.forEach((plan) => {
    const r = plan.result && typeof plan.result === "object" ? plan.result : {};
    const item = document.createElement("div");
    item.className = "saved-plan";

    const banner = document.createElement("div");
    banner.className = "saved-plan__img";
    if (window.TravelImages && plan.city) {
      const img = document.createElement("img");
      img.src = window.TravelImages.cityImage(plan.city);
      img.alt = "";
      img.addEventListener("error", () => img.remove());
      banner.appendChild(img);
    }
    item.appendChild(banner);

    const body = document.createElement("div");
    body.className = "saved-plan__body";

    const title = document.createElement("strong");
    title.className = "saved-plan__title";
    title.textContent = plan.city ? String(plan.city) : "План без назви";
    body.appendChild(title);

    const symbol = (CURRENCY_RATES[r.currency] || CURRENCY_RATES.EUR).symbol;
    const parts = [];
    if (plan.days) parts.push(`${plan.days} ${plural(Number(plan.days), ["день", "дні", "днів"])}`);
    const placesCount = countPlanPlaces(plan);
    if (placesCount) parts.push(`${placesCount} ${plural(placesCount, ["місце", "місця", "місць"])}`);
    if (plan.budget) parts.push(`бюджет ${plan.budget} ${symbol}`);
    const meta = document.createElement("div");
    meta.className = "saved-plan__meta";
    parts.forEach((text) => {
      const chip = document.createElement("span");
      chip.textContent = text;
      meta.appendChild(chip);
    });
    body.appendChild(meta);

    const actions = document.createElement("div");
    actions.className = "saved-plan__actions";

    const loadBtn = document.createElement("button");
    loadBtn.type = "button";
    loadBtn.className = "saved-plan__btn";
    loadBtn.textContent = "Завантажити";
    loadBtn.addEventListener("click", () => loadPlanIntoForm(plan));
    actions.appendChild(loadBtn);

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "saved-plan__btn saved-plan__btn--danger";
    delBtn.textContent = "Видалити";
    delBtn.addEventListener("click", () => {
      if (typeof window.deletePlan === "function") window.deletePlan(plan.id);
      renderSavedPlans();
    });
    actions.appendChild(delBtn);

    body.appendChild(actions);
    item.appendChild(body);

    list.appendChild(item);
  });
}

function loadPlanIntoForm(plan) {
  const r = plan.result && typeof plan.result === "object" ? plan.result : {};
  const setValue = (id, value) => {
    const el = document.getElementById(id);
    if (!el || value === undefined || value === null) return;
    el.value = String(value);
    el.dispatchEvent(new Event("change", { bubbles: true }));
  };
  setValue("citySelect", plan.city);
  setValue("daysSelect", plan.days);
  setValue("budgetInput", plan.budget);
  setValue("peopleSelect", r.people);
  setValue("levelSelect", r.level);
  setValue("currencySelect", r.currency);

  const types = Array.isArray(r.types) ? r.types : [];
  document.querySelectorAll('input[name="vacationType"]').forEach((cb) => {
    cb.checked = types.includes(cb.value);
    cb.dispatchEvent(new Event("change", { bubbles: true }));
  });

  const form = document.getElementById("tripForm");
  if (location.hash !== "#planner") location.hash = "#planner";
  if (form) setTimeout(() => form.requestSubmit(), 50);
}

document.addEventListener("DOMContentLoaded", renderSavedPlans);