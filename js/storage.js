// storage.js — збереження планів подорожей у localStorage.
// Усі плани лежать під одним ключем "travelPlans" як масив.
// (Стан форми зберігає script.js під іншим ключем — "travelPlannerState".)

(function () {
	const PLANS_KEY = "travelPlans";

	/**
	 * Повертає масив усіх збережених планів.
	 * Якщо нічого немає або дані пошкоджені — повертає [].
	 */
	function loadPlans() {
		try {
			const raw = localStorage.getItem(PLANS_KEY);
			if (!raw) return [];
			const plans = JSON.parse(raw);
			if (!Array.isArray(plans)) return [];
			// Відкидаємо сміття в масиві: залишаємо лише об'єкти (не null, не числа, не рядки).
			return plans.filter((p) => p && typeof p === "object");
		} catch (e) {
			console.warn("loadPlans: не вдалося прочитати плани:", e);
			return [];
		}
	}

	/**
	 * Зберігає план: { id, city, days, budget, result }.
	 * Якщо план з таким id уже є — оновлює його, інакше додає новий.
	 * Повертає збережений план або null, якщо не вийшло.
	 */
	function savePlan(plan) {
		if (!plan || plan.id === undefined || plan.id === null) {
			console.warn("savePlan: у плану має бути id");
			return null;
		}
		const record = {
			id: plan.id,
			city: plan.city,
			days: plan.days,
			budget: plan.budget,
			result: plan.result,
		};
		try {
			const plans = loadPlans();
			const index = plans.findIndex((p) => p.id === record.id);
			if (index >= 0) plans[index] = record;
			else plans.push(record);
			localStorage.setItem(PLANS_KEY, JSON.stringify(plans));
			return record;
		} catch (e) {
			console.warn("savePlan: не вдалося зберегти план:", e);
			return null;
		}
	}

	/**
	 * Видаляє план за id.
	 * Повертає true, якщо план був і його видалено, інакше false.
	 */
	function deletePlan(id) {
		try {
			const plans = loadPlans();
			const rest = plans.filter((p) => p.id !== id);
			if (rest.length === plans.length) return false;
			localStorage.setItem(PLANS_KEY, JSON.stringify(rest));
			return true;
		} catch (e) {
			console.warn("deletePlan: не вдалося видалити план:", e);
			return false;
		}
	}

	const api = { savePlan, loadPlans, deletePlan };

	if (typeof window !== "undefined") {
		window.savePlan = savePlan;
		window.loadPlans = loadPlans;
		window.deletePlan = deletePlan;
	}
	if (typeof module !== "undefined" && module.exports) {
		module.exports = api;
	}
})();