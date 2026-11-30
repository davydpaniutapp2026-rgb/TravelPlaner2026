// js/validateInput.js
// Валідація форми TravelPlanner. Підключати ПЕРЕД script.js.

const LIMITS = {
  daysMin: 1,
  daysMax: 7,
  peopleMin: 1,
  peopleMax: 10,
};

/* ---------- Робота з повідомленнями про помилки ---------- */

function setFieldError(input, message) {
  const group = input.closest('.field-group');
  let err = group.querySelector('.field-error');

  if (!err) {
    err = document.createElement('p');
    err.className = 'field-error';
    err.id = input.id + 'Error';
    err.setAttribute('role', 'alert');
    group.appendChild(err);
  }

  err.textContent = message;
  input.classList.add('is-invalid');
  input.setAttribute('aria-invalid', 'true');
  input.setAttribute('aria-describedby', err.id);
}

function clearFieldError(input) {
  const group = input.closest('.field-group');
  const err = group && group.querySelector('.field-error');
  if (err) err.remove();

  input.classList.remove('is-invalid');
  input.removeAttribute('aria-invalid');
  input.removeAttribute('aria-describedby');
}

/* ---------- Перевірка окремих полів (повертають текст помилки або '') ---------- */

function checkCity(value) {
  return value ? '' : 'Оберіть місто.';
}

function checkDays(raw) {
  if (raw === '') return 'Оберіть кількість днів.';
  const days = Number(raw);
  if (!Number.isInteger(days)) return 'Кількість днів має бути цілим числом.';
  if (days < LIMITS.daysMin || days > LIMITS.daysMax) {
    return `Кількість днів має бути від ${LIMITS.daysMin} до ${LIMITS.daysMax}.`;
  }
  return '';
}

function checkBudget(raw) {
  // type="number" повертає '' і для порожнього, і для некоректного вводу
  if (raw === '') return 'Вкажіть бюджет (число).';
  const budget = Number(String(raw).replace(',', '.'));
  if (!Number.isFinite(budget)) return 'Бюджет має бути числом.';
  if (budget <= 0) return 'Бюджет має бути більшим за 0.';
  return '';
}

function checkPeople(raw) {
  if (raw === '') return 'Оберіть кількість осіб.';
  const people = Number(raw);
  if (!Number.isInteger(people) || people < LIMITS.peopleMin || people > LIMITS.peopleMax) {
    return `Кількість осіб має бути від ${LIMITS.peopleMin} до ${LIMITS.peopleMax}.`;
  }
  return '';
}

/* ---------- Головна функція ---------- */

/**
 * Перевіряє форму й показує помилки біля полів.
 * @returns {{valid: boolean, firstInvalid: HTMLElement|null, data: object|null}}
 */
function validateInput() {
  const fields = [
    { el: document.getElementById('citySelect'),   check: checkCity },
    { el: document.getElementById('daysSelect'),   check: checkDays },
    { el: document.getElementById('budgetInput'),  check: checkBudget },
    { el: document.getElementById('peopleSelect'), check: checkPeople },
  ];

  let firstInvalid = null;

  fields.forEach(({ el, check }) => {
    const message = check(el.value.trim());
    if (message) {
      setFieldError(el, message);
      if (!firstInvalid) firstInvalid = el;
    } else {
      clearFieldError(el);
    }
  });

  if (firstInvalid) {
    return { valid: false, firstInvalid, data: null };
  }

  return {
    valid: true,
    firstInvalid: null,
    data: {
      city: fields[0].el.value,
      days: Number(fields[1].el.value),
      budget: Number(fields[2].el.value.replace(',', '.')),
      people: Number(fields[3].el.value),
    },
  };
}

/* ---------- Прибирання помилки, щойно користувач виправляє поле ---------- */

['citySelect', 'daysSelect', 'budgetInput', 'peopleSelect'].forEach((id) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('input', () => clearFieldError(el));
  el.addEventListener('change', () => clearFieldError(el));
});