const plants = Array.isArray(window.PLANTS) ? window.PLANTS : [];
const grid = document.querySelector('#plantGrid');
const searchInput = document.querySelector('#searchInput');
const visibleCount = document.querySelector('#visibleCount');
const loadMore = document.querySelector('#loadMore');
const dialog = document.querySelector('#plantDialog');
const dialogContent = document.querySelector('#dialogContent');

let activeFilter = 'all';
let shown = 12;

const text = (value) => String(value || '').toLocaleLowerCase('ru');
const includesAny = (value, terms) => terms.some((term) => text(value).includes(term));
const isBerry = (plant) => includesAny(plant.fruitType, ['ягод', 'многокостян', 'костянк', 'яблокообраз']) || Boolean(plant.fruitColor);

document.querySelector('#plantCount').textContent = plants.length;
document.querySelector('#featureCount').textContent = 18;
document.querySelector('#berryCount').textContent = plants.filter(isBerry).length;

function kindLabel(plant) {
  const form = text(plant.lifeForm);
  if (form.includes('дерев')) return 'Дерево';
  if (form.includes('кустар')) return 'Кустарник';
  if (form.includes('водн') || form.includes('погруж')) return 'Водное';
  return 'Травянистое';
}

function filteredPlants() {
  const query = text(searchInput.value).trim();
  return plants.filter((plant) => {
    const haystack = text(Object.values(plant).join(' '));
    const queryMatch = !query || haystack.includes(query);
    let filterMatch = true;
    if (activeFilter === 'ягод') filterMatch = isBerry(plant);
    else if (activeFilter !== 'all') filterMatch = text(plant.lifeForm).includes(activeFilter);
    return queryMatch && filterMatch;
  });
}

function cardTemplate(plant) {
  return `
    <article class="plant-card">
      <span class="card-kind">${kindLabel(plant)}</span>
      <h3>${plant.name}</h3>
      <p class="scientific">${plant.scientificName || 'Научное название не указано'}</p>
      <div class="card-facts">
        <span><b>Среда</b><span>${plant.habitat || '—'}</span></span>
        <span><b>Плод</b><span>${plant.fruitType || '—'}</span></span>
        ${plant.fruitColor ? `<span><b>Цвет плода</b><span>${plant.fruitColor}</span></span>` : ''}
      </div>
      <button class="card-open" type="button" data-id="${plant.id}" aria-label="Открыть карточку: ${plant.name}"></button>
    </article>`;
}

function renderCatalog() {
  const filtered = filteredPlants();
  const page = filtered.slice(0, shown);
  grid.innerHTML = page.length ? page.map(cardTemplate).join('') : '<p class="empty">Ничего не найдено. Попробуйте изменить запрос или фильтр.</p>';
  visibleCount.textContent = `Показано ${page.length} из ${filtered.length}`;
  loadMore.hidden = page.length >= filtered.length;
}

function openPlant(plant) {
  const details = [
    ['Жизненная форма', plant.lifeForm],
    ['Среда обитания', plant.habitat],
    ['Форма листа', plant.leafShape],
    ['Расположение листьев', plant.leafArrangement],
    ['Цвет листа', plant.leafColor],
    ['Край листа', plant.leafEdge],
    ['Тип плода', plant.fruitType],
    ['Цвет плода или ягоды', plant.fruitColor],
    ['Тип коры', plant.barkType],
    ['Тип стебля', plant.stemType],
    ['Корневая система', plant.rootSystemType],
    ['Размножение', plant.reproductionMethod],
    ['Продолжительность жизни', plant.lifespan],
    ['Высота', plant.plantHeight ? `${plant.plantHeight} см` : ''],
    ['Период цветения', plant.floweringPeriod],
    ['Освещённость', plant.lighting],
    ['Влажность почвы', plant.soilMoisture],
    ['Тип почвы', plant.soilType]
  ].filter(([, value]) => value);

  dialogContent.innerHTML = `<div class="dialog-body">
    <p class="eyebrow">Карточка растения</p>
    <h2>${plant.name}</h2>
    <p class="dialog-scientific">${plant.scientificName || ''}</p>
    <div class="detail-grid">${details.map(([label, value]) => `<div class="detail"><small>${label}</small><strong>${value}</strong></div>`).join('')}</div>
  </div>`;
  dialog.showModal();
}

grid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-id]');
  if (!button) return;
  const plant = plants.find((item) => item.id === button.dataset.id);
  if (plant) openPlant(plant);
});

document.querySelector('#dialogClose').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
searchInput.addEventListener('input', () => { shown = 12; renderCatalog(); });
loadMore.addEventListener('click', () => { shown += 12; renderCatalog(); });

document.querySelector('#filterPills').addEventListener('click', (event) => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  activeFilter = button.dataset.filter;
  shown = 12;
  document.querySelectorAll('.pill').forEach((pill) => pill.classList.toggle('active', pill === button));
  renderCatalog();
});

function uniqueValues(key, matcher = () => true) {
  return [...new Set(plants.map((plant) => plant[key]).filter((value) => value && matcher(value)))].sort((a, b) => a.localeCompare(b, 'ru'));
}

function addOptions(selectId, values) {
  const select = document.querySelector(selectId);
  values.forEach((value) => select.add(new Option(value, value)));
}

addOptions('#arrangementSelect', uniqueValues('leafArrangement'));
addOptions('#fruitSelect', uniqueValues('fruitType'));
addOptions('#fruitColorSelect', uniqueValues('fruitColor'));

document.querySelector('#identifierForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const criteria = [
    ['lifeForm', document.querySelector('#lifeFormSelect').value],
    ['leafArrangement', document.querySelector('#arrangementSelect').value],
    ['fruitType', document.querySelector('#fruitSelect').value],
    ['fruitColor', document.querySelector('#fruitColorSelect').value],
    ['habitat', document.querySelector('#habitatInput').value.trim()]
  ].filter(([, value]) => value);

  const ranked = plants.map((plant) => {
    const matched = criteria.filter(([key, value]) => text(plant[key]).includes(text(value))).length;
    return { plant, matched };
  }).filter((item) => criteria.length === 0 || item.matched > 0)
    .sort((a, b) => b.matched - a.matched || a.plant.name.localeCompare(b.plant.name, 'ru'))
    .slice(0, 9);

  const summary = document.querySelector('#matchSummary');
  const matchGrid = document.querySelector('#matchGrid');
  summary.hidden = false;
  summary.textContent = criteria.length ? `Лучшие совпадения по ${criteria.length} выбранным признакам` : 'Выберите хотя бы один признак для более точного результата';
  matchGrid.innerHTML = ranked.length ? ranked.map(({ plant, matched }) => `
    <article class="match-card">
      <p class="score">Совпало признаков: ${matched} из ${criteria.length}</p>
      <h3>${plant.name}</h3>
      <p>${plant.lifeForm || ''}</p>
      <button class="button ghost" type="button" data-match-id="${plant.id}">Открыть карточку</button>
    </article>`).join('') : '<p class="empty">Совпадений нет. Уберите один из признаков.</p>';
  matchGrid.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

document.querySelector('#matchGrid').addEventListener('click', (event) => {
  const button = event.target.closest('[data-match-id]');
  if (!button) return;
  const plant = plants.find((item) => item.id === button.dataset.matchId);
  if (plant) openPlant(plant);
});

renderCatalog();

