/**
 * @file calculateCost.js — розрахунок вартості подорожі та порівняння з бюджетом.
 * Працює і в Node.js (тести: `require`), і в браузері (`window.calculateCost`).
 */

/** База даних { base, cities }, усі ціни в EUR. У браузері її кладе в window файл data.js. */
const DATA = typeof module !== "undefined" && module.exports ? require("./data.js") : window.TRAVEL_DATA;

const LEVELS = { economy: "price_econ", comfort: "price_comf" };
const PLACE_TYPES = ["culture", "active", "food"];

/** Максимум місць на один день маршруту. */
const MAX_PLACES_PER_DAY = 2;

const round2 = (n) => Math.round(n * 100) / 100;
/** Переводить суму в центи (цілі числа), щоб порівнювати гроші без помилок float. */
const toCents = (n) => Math.round(n * 100);
const isPositiveInt = (n) => Number.isInteger(n) && n >= 1;

/**
 * Фільтрує місця міста за типом (culture / active / food).
 * @param {string} city Назва міста з бази даних, наприклад "Лісабон".
 * @param {string} [type] Тип місць. Якщо не передано, повертає всі місця міста.
 * @param {object} [data] База даних (за замовчуванням DATA).
 * @returns {Array<object>} Місця з полями name, type, ticket, price_econ, price_comf, rating.
 * @throws {Error} Якщо міста або типу немає в базі.
 */
function filterPlacesByType(city, type, data = DATA) {
  const cityData = data.cities[city];
  if (!cityData || !Array.isArray(cityData.places)) {
    throw new Error(`Невідоме місто: ${city}`);
  }
  if (type === undefined || type === null) return cityData.places;
  if (!PLACE_TYPES.includes(type)) {
    throw new Error(`Невідомий тип місць: ${type}`);
  }
  return cityData.places.filter((p) => p.type === type);
}

/**
 * Рахує вартість подорожі й порівнює її з бюджетом.
 * Формула: проживання = (житло + їжа + транспорт) × coef міста × дні × особи;
 * місця = сума цін обраних місць × особи; різниця = бюджет − разом.
 * @param {object} params Параметри розрахунку.
 * @param {string} params.city Назва міста.
 * @param {number} params.days Кількість днів.
 * @param {number} params.people Кількість осіб.
 * @param {string} params.level Рівень комфорту: "economy" або "comfort".
 * @param {string[]} [params.selectedPlaces] Назви обраних місць.
 * @param {number} params.budget Бюджет в EUR.
 * @param {object} [data] База даних (за замовчуванням DATA).
 * @returns {object} Результат: livingCost, placesCost, total (усі суми в EUR),
 *   enough (чи вистачає бюджету) і difference (залишок, якщо вистачає, або нестача, якщо ні).
 * @throws {Error} Якщо параметри некоректні (місто, рівень, дні, особи, бюджет, місця).
 * @example
 * calculateCost({ city: "Лісабон", days: 3, people: 1, level: "economy",
 *   selectedPlaces: ["Башта Белен"], budget: 250 });
 */
function calculateCost(params, data = DATA) {
  const { city, days, people, level, selectedPlaces = [], budget } = params || {};

  // --- Валідація ---
  if (!city || !Object.prototype.hasOwnProperty.call(data.cities, city)) throw new Error(`Невідоме місто: ${city}`);
  if (!LEVELS[level]) throw new Error(`Невідомий рівень комфорту: ${level}`);
  if (!isPositiveInt(days)) throw new Error("Кількість днів має бути цілим числом ≥ 1");
  if (!isPositiveInt(people)) throw new Error("Кількість осіб має бути цілим числом ≥ 1");
  if (typeof budget !== "number" || !Number.isFinite(budget) || budget < 0) {
    throw new Error("Бюджет має бути невід'ємним числом");
  }
  if (!Array.isArray(selectedPlaces)) throw new Error("selectedPlaces має бути масивом");

  const cityData = data.cities[city];

  // 1–2. Проживання: (житло + їжа + транспорт) × coef × days × people
  const perDay = data.base[level].reduce((a, c) => a + c, 0);
  const livingCost = perDay * cityData.coef * days * people;

  // 3. Місця: ціна за рівнем × people (безкоштовні дають 0)
  const priceKey = LEVELS[level];
  let placesPerPerson = 0;
  for (const name of selectedPlaces) {
    const place = cityData.places.find((p) => p.name === name);
    if (!place) throw new Error(`Місця «${name}» немає в місті ${city}`);
    placesPerPerson += place[priceKey];
  }
  const placesCost = placesPerPerson * people;

  // 4–5. Разом і різниця з бюджетом.
  // ВИПАДОК «бюджет точно дорівнює вартості»: бюджету ВИСТАЧАЄ (enough = true, difference = 0).
  // Порівняння робимо в центах (цілі числа): через float 55 × 1,1 (Рим, economy, 1 день, 1 особа)
  // дає 60.50000000000001, і пряме `budget - total` для бюджету рівно 60,5 вважало б, що бракує
  // 7e-15. Так само це захищає бюджет, перерахований із гривень чи доларів (budget / rate).
  const total = livingCost + placesCost;
  const diffCents = toCents(budget) - toCents(total);

  return {
    livingCost: round2(livingCost),
    placesCost: round2(placesCost),
    total: round2(total),
    enough: diffCents >= 0,
    difference: Math.abs(diffCents) / 100, // залишок, якщо вистачає; нестача, якщо ні
  };
}

/**
 * Будує маршрут: обирає місця за типами й найвищим рейтингом і рівномірно розподіляє їх по днях.
 *
 * Алгоритм:
 *  1. Беремо місця міста обраних типів і сортуємо: рейтинг ↓, потім ціна рівня ↑, потім назва А→Я.
 *  2. Лишаємо найкращі `days × MAX_PLACES_PER_DAY` місць.
 *  3. Роздаємо місця по колу (місце №i → день i % days). Так у будь-які два дні кількість
 *     місць відрізняється не більше ніж на 1, а найкращі місця потрапляють у різні дні.
 *
 * Розібрані випадки (жоден не кидає помилку, маршрут будується завжди):
 *  • Місць МЕНШЕ, ніж днів: частина днів лишається вільною (0 місць), в інших по 1. Різниця ≤ 1.
 *  • Місць НЕМАЄ взагалі (у місті немає місць обраних типів): усі дні вільні, `freeDays = days`.
 *  • Місць БІЛЬШЕ, ніж days × MAX_PLACES_PER_DAY: беремо найкращі за рейтингом,
 *    решту рахуємо в `skipped`.
 *  • ОДНАКОВІ рейтинги: порядок детермінований. Спершу дешевше (економить бюджет), далі за
 *    назвою. Для тих самих даних маршрут завжди той самий.
 *  • `types` не передано або порожній масив: фільтра немає, беруться всі типи.
 *  • Невідомий тип, місто, рівень або некоректна кількість днів: зрозуміла помилка.
 *
 * @param {object} params Параметри маршруту.
 * @param {string} params.city Назва міста.
 * @param {number} params.days Кількість днів.
 * @param {string} [params.level] Рівень комфорту: "economy" або "comfort". Потрібен лише для
 *   порівняння цін при однакових рейтингах (за замовчуванням economy).
 * @param {string[]} [params.types] Типи місць: "culture", "active", "food".
 * @param {object} [data] База даних (за замовчуванням DATA).
 * @returns {object} Маршрут: days (масив днів з полями day і places), placeNames (назви обраних
 *   місць), freeDays (кількість вільних днів) і skipped (скільки місць не поміщено в ліміт).
 * @throws {Error} Якщо параметри некоректні.
 * @example
 * buildItinerary({ city: "Рим", days: 3, types: ["culture", "food"] });
 */
function buildItinerary(params, data = DATA) {
  const { city, days, level = "economy", types } = params || {};

  if (!city || !Object.prototype.hasOwnProperty.call(data.cities, city)) throw new Error(`Невідоме місто: ${city}`);
  if (!LEVELS[level]) throw new Error(`Невідомий рівень комфорту: ${level}`);
  if (!isPositiveInt(days)) throw new Error("Кількість днів має бути цілим числом ≥ 1");
  if (types !== undefined && !Array.isArray(types)) throw new Error("types має бути масивом");

  const typeList = types && types.length > 0 ? types : PLACE_TYPES;
  for (const t of typeList) {
    if (!PLACE_TYPES.includes(t)) throw new Error(`Невідомий тип місць: ${t}`);
  }

  const priceKey = LEVELS[level];
  const compareNames = (a, b) => (a < b ? -1 : a > b ? 1 : 0); // без залежності від локалі

  const sorted = data.cities[city].places
    .filter((p) => typeList.includes(p.type))
    .sort((a, b) => b.rating - a.rating || a[priceKey] - b[priceKey] || compareNames(a.name, b.name));

  const chosen = sorted.slice(0, days * MAX_PLACES_PER_DAY);

  const plan = Array.from({ length: days }, (_, i) => ({ day: i + 1, places: [] }));
  chosen.forEach((place, i) => plan[i % days].places.push(place));

  return {
    days: plan,
    placeNames: chosen.map((p) => p.name),
    freeDays: plan.filter((d) => d.places.length === 0).length,
    skipped: sorted.length - chosen.length,
  };
}

/**
 * Рахує вартість для обох рівнів комфорту одразу.
 * @param {object} params Ті самі параметри, що й у calculateCost, але без `level`.
 * @param {object} [data] База даних (за замовчуванням DATA).
 * @returns {object} Об'єкт з полями economy і comfort: результати calculateCost для кожного рівня.
 */
function calculateBothLevels(params, data = DATA) {
  return {
    economy: calculateCost({ ...params, level: "economy" }, data),
    comfort: calculateCost({ ...params, level: "comfort" }, data),
  };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { calculateCost, calculateBothLevels, filterPlacesByType, buildItinerary, MAX_PLACES_PER_DAY, DATA };
}
if (typeof window !== "undefined") {
  window.calculateCost = calculateCost;
  window.calculateBothLevels = calculateBothLevels;
  window.filterPlacesByType = filterPlacesByType;
  window.buildItinerary = buildItinerary;
}