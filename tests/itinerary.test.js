// Тести побудови маршруту (buildItinerary) і випадку «бюджет = вартість». Запуск: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { buildItinerary, calculateCost, MAX_PLACES_PER_DAY, DATA } =
  require(path.join(__dirname, "..", "js", "calculateCost.js"));

const TYPES = ["culture", "active", "food"];
const counts = (it) => it.days.map((d) => d.places.length);
const spread = (it) => Math.max(...counts(it)) - Math.min(...counts(it));

// ---------- Вибір за типом і рейтингом ----------
test("обираються лише місця обраних типів", () => {
  const it = buildItinerary({ city: "Рим", days: 3, types: ["food"] });
  const all = it.days.flatMap((d) => d.places);
  assert.ok(all.length > 0);
  assert.ok(all.every((p) => p.type === "food"));
});

test("найвищий рейтинг: якщо місць більше за ліміт, лишаються найкращі", () => {
  // Барселона, food: рейтинги 4.8, 4.5, 4.4, 4.4 (4 місця). 1 день = ліміт 2 місця.
  const it = buildItinerary({ city: "Барселона", days: 1, types: ["food"] });
  assert.deepEqual(it.placeNames, ["Sensi Tapas", "Ринок Бокерія"]);
  assert.equal(it.skipped, 2);
});

// ---------- Рівномірний розподіл (різниця ≤ 1) ----------
test("розподіл рівномірний для всіх міст, комбінацій типів і днів 1–14", () => {
  const combos = [["culture"], ["active"], ["food"], ["culture", "active"], ["culture", "food"],
    ["active", "food"], TYPES];
  for (const city of Object.keys(DATA.cities)) {
    for (const types of combos) {
      for (let days = 1; days <= 14; days++) {
        const it = buildItinerary({ city, days, types });
        const ctx = `${city} / ${types} / ${days} дн.`;
        assert.equal(it.days.length, days, ctx);
        assert.ok(spread(it) <= 1, `${ctx}: різниця ${spread(it)} > 1 (${counts(it)})`);
        assert.ok(Math.max(...counts(it)) <= MAX_PLACES_PER_DAY, `${ctx}: більше ліміту на день`);
        const names = it.days.flatMap((d) => d.places.map((p) => p.name));
        assert.equal(new Set(names).size, names.length, `${ctx}: місце повторюється`);
      }
    }
  }
});

// ---------- Нестача місць ----------
test("місць менше, ніж днів: частина днів вільна, різниця ≤ 1, помилки немає", () => {
  // Лісабон, food: 3 місця на 5 днів
  const it = buildItinerary({ city: "Лісабон", days: 5, types: ["food"] });
  assert.deepEqual(counts(it), [1, 1, 1, 0, 0]);
  assert.equal(it.freeDays, 2);
  assert.equal(it.skipped, 0);
});

test("місць немає взагалі: усі дні вільні, маршрут будується", () => {
  const fake = { base: DATA.base, cities: { Тест: { country: "—", coef: 1, places: [] } } };
  const it = buildItinerary({ city: "Тест", days: 3, types: ["food"] }, fake);
  assert.deepEqual(counts(it), [0, 0, 0]);
  assert.equal(it.freeDays, 3);
});

test("місць рівно стільки, скільки слотів: усі дні повні", () => {
  // Рим, culture: 4 місця = 2 дні × 2
  const it = buildItinerary({ city: "Рим", days: 2, types: ["culture"] });
  assert.deepEqual(counts(it), [2, 2]);
  assert.equal(it.freeDays, 0);
});

// ---------- Однакові рейтинги ----------
test("однакові рейтинги: спершу дешевше, далі за назвою; порядок стабільний", () => {
  const place = (name, price) => ({ name, type: "food", ticket: false, price_econ: price, price_comf: price, rating: 4.5 });
  const fake = { base: DATA.base, cities: { Тест: { country: "—", coef: 1,
    places: [place("Б", 10), place("А", 10), place("В", 5), place("Г", 20)] } } };
  const first = buildItinerary({ city: "Тест", days: 2, types: ["food"] }, fake);
  const second = buildItinerary({ city: "Тест", days: 2, types: ["food"] }, fake);
  // порядок: В (5), А (10), Б (10), Г (20); по колу на 2 дні: день 1 = В, Б; день 2 = А, Г
  assert.deepEqual(first.days.map((d) => d.places.map((p) => p.name)), [["В", "Б"], ["А", "Г"]]);
  assert.deepEqual(second.placeNames, first.placeNames);
});

// ---------- Типи за замовчуванням і помилки ----------
test("types не передано або порожній: беруться всі типи", () => {
  const a = buildItinerary({ city: "Париж", days: 4 });
  const b = buildItinerary({ city: "Париж", days: 4, types: [] });
  const c = buildItinerary({ city: "Париж", days: 4, types: TYPES });
  assert.deepEqual(a.placeNames, c.placeNames);
  assert.deepEqual(b.placeNames, c.placeNames);
});

test("некоректні параметри: зрозумілі помилки", () => {
  const ok = { city: "Рим", days: 2, types: ["food"] };
  assert.throws(() => buildItinerary({ ...ok, city: "Мадрид" }), /Невідоме місто/);
  assert.throws(() => buildItinerary({ ...ok, days: 0 }), /днів/);
  assert.throws(() => buildItinerary({ ...ok, days: 2.5 }), /днів/);
  assert.throws(() => buildItinerary({ ...ok, types: ["sport"] }), /тип/);
  assert.throws(() => buildItinerary({ ...ok, level: "lux" }), /рівень/);
  assert.throws(() => buildItinerary({ ...ok, types: "food" }), /масивом/);
});

// ---------- Бюджет точно дорівнює вартості ----------
test("бюджет = вартість: вистачає, залишок 0 (без помилок float)", () => {
  // Рим (coef 1,1), economy: 55 × 1,1 = 60.50000000000001 у float, бюджет рівно 60,5
  const r = calculateCost({ city: "Рим", days: 1, people: 1, level: "economy", budget: 60.5 });
  assert.equal(r.total, 60.5);
  assert.equal(r.enough, true);
  assert.equal(r.difference, 0);
});

test("бюджет на 1 цент менший за вартість: не вистачає, нестача 0,01", () => {
  const r = calculateCost({ city: "Лісабон", days: 1, people: 1, level: "economy", budget: 54.99 });
  assert.equal(r.enough, false);
  assert.equal(r.difference, 0.01);
});

test("бюджет, перерахований з іншої валюти, що точно дорівнює вартості, вистачає", () => {
  const rate = 1.08; // USD
  const total = calculateCost({ city: "Барселона", days: 3, people: 3, level: "economy", budget: 1e6 }).total;
  const usd = Math.round(total * rate * 100) / 100;
  const r = calculateCost({ city: "Барселона", days: 3, people: 3, level: "economy", budget: usd / rate });
  assert.equal(r.enough, true);
});

// ---------- Додаткові крайові випадки розрахунку (власна база, не залежить від data.js) ----------
// Проживання: 20 + 25 + 10 = 55 за день на особу (economy), coef = 1.
const edgeData = {
  base: { economy: [20, 25, 10], comfort: [40, 45, 20] },
  cities: {
    Тест: {
      country: "—",
      coef: 1,
      places: [
        { name: "Парк", type: "culture", ticket: false, price_econ: 0, price_comf: 0, rating: 4.5 },
        { name: "Музей", type: "culture", ticket: true, price_econ: 10, price_comf: 15, rating: 4.7 },
      ],
    },
  },
};

test("нульовий бюджет: не вистачає, нестача дорівнює повній вартості", () => {
  const r = calculateCost({ city: "Тест", days: 1, people: 1, level: "economy", budget: 0 }, edgeData);
  assert.equal(r.total, 55);
  assert.equal(r.enough, false);
  assert.equal(r.difference, 55);
});

test("безкоштовне місце не збільшує вартість: бюджет = проживання, вистачає", () => {
  const r = calculateCost(
    { city: "Тест", days: 1, people: 2, level: "economy", selectedPlaces: ["Парк"], budget: 110 },
    edgeData
  );
  assert.equal(r.placesCost, 0);
  assert.equal(r.total, 110);
  assert.equal(r.enough, true);
  assert.equal(r.difference, 0);
});

test("платне місце множиться на кількість осіб: бюджет = вартість, залишок 0", () => {
  // 55 × 3 особи = 165 за проживання + 10 × 3 особи = 30 за музей = 195
  const r = calculateCost(
    { city: "Тест", days: 1, people: 3, level: "economy", selectedPlaces: ["Музей"], budget: 195 },
    edgeData
  );
  assert.equal(r.livingCost, 165);
  assert.equal(r.placesCost, 30);
  assert.equal(r.total, 195);
  assert.equal(r.enough, true);
  assert.equal(r.difference, 0);
});