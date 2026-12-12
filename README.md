# Определитель растений

Учебный сайт построен на основе онтологии Protégé из файла
`../outputs/opredelitel-rasteniy.ttl`.

## Как связаны Protégé и сайт

В онтологии используются два основных класса:

- `Plant` — растение;
- `PlantFeature` — карточка признаков растения.

Экземпляр `Plant` связан с экземпляром `PlantFeature` объектным свойством
`hasFeature`. Признаки хранятся как свойства `lifeForm`, `habitat`,
`leafShape`, `leafArrangement`, `fruitType`, `fruitColor` и другие.

Основной Python-скрипт `scripts/build_data.py`:

1. читает Turtle/OWL-файл;
2. находит экземпляры классов `Plant` и `PlantFeature`;
3. связывает их через `hasFeature`;
4. создаёт `dist/data.js` и `dist/plants.json` для интерфейса сайта.

Таким образом, данные не переписаны вручную: при изменении базы Protégé нужно
повторно выполнить сборку данных.

## Структура проекта

- `dist/index.html` — семантическая разметка сайта;
- `dist/styles.css` — адаптивное оформление;
- `dist/app.js` — каталог, фильтры, карточки и определитель;
- `dist/data.js` — автоматически созданные данные;
- `app.py` — локальный Python-сервер и API поиска растений;
- `scripts/build_data.py` — импорт из Protégé на Python;
- `scripts/build-data.mjs` — альтернативный импорт на Node.js;
- `scripts/validate-data.mjs` — проверка полноты данных;
- `.openai/hosting.json` — конфигурация публикации.

## Сборка и проверка

```powershell
python scripts/build_data.py
python app.py
node scripts/validate-data.mjs
node --check dist/app.js
```

## Пример логики запроса

Для поиска деревьев с плодами используются значения `lifeForm` и `fruitType`
из соответствующей карточки `PlantFeature`. Цвет плода берётся из
`fruitColor`, добавленного в ту же онтологию.

