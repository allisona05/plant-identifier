import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const source = fs.readFileSync(path.join(root, 'dist', 'data.js'), 'utf8');
const context = { window: {} };
vm.createContext(context);
vm.runInContext(source, context);

const plants = context.window.PLANTS;
const required = ['name', 'scientificName', 'lifeForm', 'habitat', 'leafShape', 'fruitType'];

if (!Array.isArray(plants)) throw new Error('PLANTS должен быть массивом');
if (plants.length !== 97) throw new Error(`Ожидалось 97 растений, получено ${plants.length}`);

const missing = plants.filter((plant) => required.some((key) => !plant[key]));
if (missing.length) throw new Error(`Не заполнены обязательные поля: ${missing.map((plant) => plant.name).join(', ')}`);

const names = new Set(plants.map((plant) => plant.name));
if (names.size !== plants.length) throw new Error('Обнаружены повторяющиеся названия растений');

const coloredFruits = plants.filter((plant) => plant.fruitColor);
if (coloredFruits.length < 20) throw new Error(`Слишком мало цветов плодов: ${coloredFruits.length}`);

console.log(`Проверено: ${plants.length} растений, ${coloredFruits.length} цветов плодов, дубликатов нет.`);

