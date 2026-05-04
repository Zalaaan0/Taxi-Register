const apiHost = 'https://iit-playground.arondev.hu/api';
const brands = [
  'Toyota', 'Honda', 'Ford', 'Chevrolet', 'Nissan', 'BMW', 'Mercedes-Benz',
  'Volkswagen', 'Audi', 'Hyundai', 'Kia', 'Subaru', 'Lexus', 'Mazda',
  'Tesla', 'Jeep', 'Porsche', 'Volvo', 'Jaguar', 'Land Rover'
];

const elements = {
  neptunPanel: document.getElementById('neptun-panel'),
  dashboard: document.getElementById('dashboard'),
  neptunForm: document.getElementById('neptun-form'),
  neptunInput: document.getElementById('neptun-input'),
  neptunValue: document.getElementById('neptun-value'),
  carTableBody: document.querySelector('#car-table tbody'),
  emptyList: document.getElementById('empty-list'),
  detailPanel: document.getElementById('detail-panel'),
  formTitle: document.getElementById('form-title'),
  carForm: document.getElementById('car-form'),
  carId: document.getElementById('car-id'),
  brandInput: document.getElementById('brand-input'),
  modelInput: document.getElementById('model-input'),
  ownerInput: document.getElementById('owner-input'),
  commissionInput: document.getElementById('commission-input'),
  electricInput: document.getElementById('electric-input'),
  fuelInput: document.getElementById('fuel-input'),
  deleteButton: document.getElementById('delete-button'),
  resetButton: document.getElementById('reset-button'),
  refreshButton: document.getElementById('refresh-button'),
  switchNeptunInput: document.getElementById('switch-neptun-input'),
  switchNeptunButton: document.getElementById('switch-neptun-button'),
  messageArea: document.getElementById('message-area')
};

let appState = {
  neptun: null,
  selectedId: null,
  currentCars: []
};

function parseQuery() {
  const params = new URLSearchParams(window.location.search);
  const neptun = params.get('neptun')?.trim().toUpperCase() || null;
  const id = params.get('id');
  return {
    neptun,
    selectedId: id ? Number(id) : null
  };
}

function updateQuery({ neptun, selectedId }, replace = true) {
  const params = new URLSearchParams();
  if (neptun) params.set('neptun', neptun);
  if (selectedId) params.set('id', selectedId);
  const url = `${window.location.pathname}?${params.toString()}`;
  if (replace) {
    window.history.replaceState({}, '', url);
  } else {
    window.history.pushState({}, '', url);
  }
}

function setMessage(text, type = 'success') {
  elements.messageArea.innerHTML = `<div class="message ${type}">${text}</div>`;
}

function clearMessage() {
  elements.messageArea.innerHTML = '';
}

function showSection() {
  const hasNeptun = Boolean(appState.neptun);
  elements.neptunPanel.classList.toggle('hidden', hasNeptun);
  elements.dashboard.classList.toggle('hidden', !hasNeptun);
}

function buildBrandOptions() {
  elements.brandInput.innerHTML = brands
    .map((brand) => `<option value="${brand}">${brand}</option>`)
    .join('');
}

function fillIdentification(neptun) {
  appState.neptun = neptun;
  elements.neptunValue.textContent = neptun;
  localStorage.setItem('taxi-neptun', neptun);
  updateQuery({ neptun, selectedId: appState.selectedId });
}

function highlightSelectedRow() {
  const rows = elements.carTableBody.querySelectorAll('tr');
  rows.forEach((row) => {
    const rowId = Number(row.dataset.id);
    row.classList.toggle('selected', rowId === appState.selectedId);
  });
}

function renderCarList(cars) {
  appState.currentCars = cars;
  elements.carTableBody.innerHTML = '';

  if (!cars.length) {
    elements.emptyList.classList.remove('hidden');
    return;
  }

  elements.emptyList.classList.add('hidden');

  cars.forEach((car) => {
    const row = document.createElement('tr');
    row.dataset.id = car.id;
    row.innerHTML = `
      <td>${car.id}</td>
      <td>${car.brand}</td>
      <td>${car.model}</td>
      <td>${car.electric ? 'elektromos' : car.fuelUse.toFixed(1)}</td>
    `;
    row.addEventListener('click', () => {
      appState.selectedId = car.id;
      updateQuery({ neptun: appState.neptun, selectedId: car.id }, false);
      showCarDetails(car);
      highlightSelectedRow();
    });
    elements.carTableBody.appendChild(row);
  });

  highlightSelectedRow();
}

function renderDetails(car) {
  elements.detailPanel.innerHTML = `
    <dl>
      <div class="field-group"><dt>ID:</dt><dd>${car.id}</dd></div>
      <div class="field-group"><dt>Márka:</dt><dd>${car.brand}</dd></div>
      <div class="field-group"><dt>Modell:</dt><dd>${car.model}</dd></div>
      <div class="field-group"><dt>Tulajdonos:</dt><dd>${car.owner}</dd></div>
      <div class="field-group"><dt>Üzembe helyezés:</dt><dd>${car.dayOfCommission}</dd></div>
      <div class="field-group"><dt>Elektromos:</dt><dd>${car.electric ? 'Igen' : 'Nem'}</dd></div>
      <div class="field-group"><dt>Fogyasztás:</dt><dd>${car.electric ? '0,0' : car.fuelUse.toFixed(1)} l/100km</dd></div>
    </dl>
  `;
}

function populateForm(car = null) {
  if (!car) {
    elements.formTitle.textContent = 'Új autó hozzáadása';
    elements.carId.value = '0';
    elements.brandInput.value = brands[0];
    elements.modelInput.value = '';
    elements.ownerInput.value = '';
    elements.commissionInput.value = '';
    elements.electricInput.checked = false;
    elements.fuelInput.value = '';
    elements.deleteButton.classList.add('hidden');
    appState.selectedId = null;
    updateQuery({ neptun: appState.neptun, selectedId: null }, false);
    highlightSelectedRow();
    return;
  }

  elements.formTitle.textContent = `Autó módosítása: ${car.brand} ${car.model}`;
  elements.carId.value = String(car.id);
  elements.brandInput.value = car.brand;
  elements.modelInput.value = car.model;
  elements.ownerInput.value = car.owner;
  elements.commissionInput.value = car.dayOfCommission;
  elements.electricInput.checked = car.electric;
  elements.fuelInput.value = car.fuelUse;
  elements.deleteButton.classList.remove('hidden');
}

function showCarDetails(car) {
  renderDetails(car);
  populateForm(car);
}

async function fetchJson(url, options = {}) {
  try {
    const response = await fetch(url, options);
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const message = data?.message || `${response.status} hiba történt a szerverrel.`;
      throw new Error(message);
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Hálózati hiba történt.');
  }
}

function validateCarBody(car) {
  if (!brands.includes(car.brand)) return 'Érvénytelen autómárka választás.';
  if (typeof car.model !== 'string' || !car.model.trim()) return 'A modell megadása kötelező.';
  if (!/.* .+/.test(car.owner.trim())) return 'A tulajdonos neve legalább egy szóközt kell tartalmazzon.';
  if (!car.dayOfCommission || Number.isNaN(new Date(car.dayOfCommission).getTime())) return 'Érvényes üzembe helyezési dátum szükséges.';
  if (new Date(car.dayOfCommission) > new Date()) return 'A dátum nem lehet a jövőben.';
  if (car.electric) {
    if (car.fuelUse !== 0) return 'Elektromos autónál a fogyasztásnak 0-nak kell lennie.';
  } else {
    if (car.fuelUse <= 0) return 'Nem elektromos autónál a fogyasztásnak nagyobbnak kell lennie 0-nál.';
  }
  return null;
}

function getFormData() {
  return {
    id: Number(elements.carId.value) || 0,
    brand: elements.brandInput.value,
    model: elements.modelInput.value.trim(),
    owner: elements.ownerInput.value.trim(),
    dayOfCommission: elements.commissionInput.value,
    electric: elements.electricInput.checked,
    fuelUse: Number(elements.fuelInput.value) || 0
  };
}

async function loadCars() {
  if (!appState.neptun) return;
  clearMessage();
  const url = `${apiHost}/${appState.neptun}/car`;
  try {
    const cars = await fetchJson(url);
    renderCarList(cars);
    if (appState.selectedId) {
      const selected = cars.find((car) => car.id === appState.selectedId);
      if (selected) {
        showCarDetails(selected);
      } else {
        elements.detailPanel.innerHTML = '<p class="note">A kiválasztott autó nem található. Válasszon egy másikat a listából.</p>';
        populateForm();
      }
    } else {
      elements.detailPanel.innerHTML = '<p class="note">Jelöljön ki egy autót a listában a részletek megjelenítéséhez.</p>';
      populateForm();
    }
  } catch (error) {
    setMessage(error.message, 'error');
  }
}

async function loadCarById(id) {
  if (!appState.neptun || !id) return;
  clearMessage();
  const url = `${apiHost}/${appState.neptun}/car/${id}`;
  try {
    const car = await fetchJson(url);
    showCarDetails(car);
  } catch (error) {
    setMessage(error.message, 'error');
  }
}

async function createCar(car) {
  if (appState.currentCars.length >= 10) {
    setMessage('Maximum 10 autó tárolható egy Neptun kódhoz.', 'warning');
    return;
  }

  const url = `${apiHost}/${appState.neptun}/car`;
  try {
    const created = await fetchJson(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(car)
    });
    setMessage(`Autó létrehozva: ${created.brand} ${created.model}`, 'success');
    appState.selectedId = created.id;
    updateQuery({ neptun: appState.neptun, selectedId: created.id }, false);
    await loadCars();
  } catch (error) {
    setMessage(error.message, 'error');
  }
}

async function updateCar(car) {
  const url = `${apiHost}/${appState.neptun}/car`;
  try {
    const updated = await fetchJson(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(car)
    });
    setMessage(`Autó módosítva: ${updated.brand} ${updated.model}`, 'success');
    await loadCars();
  } catch (error) {
    setMessage(error.message, 'error');
  }
}

async function deleteCar(id) {
  const url = `${apiHost}/${appState.neptun}/car/${id}`;
  try {
    await fetchJson(url, { method: 'DELETE' });
    setMessage('Autó sikeresen törölve.', 'success');
    populateForm();
    await loadCars();
  } catch (error) {
    setMessage(error.message, 'error');
  }
}

function handleNeptunForm(event) {
  event.preventDefault();
  const neptun = elements.neptunInput.value.trim().toUpperCase();
  if (!neptun || neptun.length !== 6) {
    setMessage('Adjon meg érvényes 6 karakteres Neptun kódot.', 'warning');
    return;
  }
  fillIdentification(neptun);
  showSection();
  loadCars();
}

function handleFormSubmit(event) {
  event.preventDefault();
  const car = getFormData();
  const error = validateCarBody(car);
  if (error) {
    setMessage(error, 'warning');
    return;
  }
  clearMessage();
  if (car.id && car.id > 0) {
    updateCar(car);
  } else {
    car.id = 0;
    createCar(car);
  }
}

function handleDeleteClick() {
  const id = Number(elements.carId.value);
  if (!id) return;
  if (!confirm('Biztosan törli az autót?')) return;
  deleteCar(id);
}

function handleResetForm() {
  populateForm();
  elements.detailPanel.innerHTML = '<p class="note">Új autó hozzáadása után a listában jelenik meg.</p>';
}

function handleSwitchNeptun() {
  const value = elements.switchNeptunInput.value.trim().toUpperCase();
  if (!value || value.length !== 6) {
    setMessage('Adjon meg érvényes 6 karakteres Neptun kódot a váltáshoz.', 'warning');
    return;
  }
  appState.selectedId = null;
  fillIdentification(value);
  elements.switchNeptunInput.value = '';
  loadCars();
}

function handleRefresh() {
  loadCars();
}

function init() {
  buildBrandOptions();
  const query = parseQuery();

  const remembered = localStorage.getItem('taxi-neptun');
  if (query.neptun) {
    fillIdentification(query.neptun);
  } else if (remembered) {
    fillIdentification(remembered);
  }

  if (appState.neptun) {
    appState.selectedId = query.selectedId;
  }

  showSection();

  elements.neptunForm.addEventListener('submit', handleNeptunForm);
  elements.carForm.addEventListener('submit', handleFormSubmit);
  elements.deleteButton.addEventListener('click', handleDeleteClick);
  elements.resetButton.addEventListener('click', handleResetForm);
  elements.refreshButton.addEventListener('click', handleRefresh);
  elements.switchNeptunButton.addEventListener('click', handleSwitchNeptun);

  if (appState.neptun) {
    loadCars();
  }
}

window.addEventListener('DOMContentLoaded', init);
