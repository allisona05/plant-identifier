import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const ttlPath = path.resolve(root, '..', 'outputs', 'opredelitel-rasteniy.ttl');
const outPath = path.resolve(root, 'dist', 'data.js');
const ttl = fs.readFileSync(ttlPath, 'utf8');

const features = new Map();
const plants = [];

function readProps(block) {
  const props = {};
  const re = /:([A-Za-z][A-Za-z0-9_]*)\s+"((?:[^"\\]|\\.)*)"/g;
  for (const match of block.matchAll(re)) {
    props[match[1]] = match[2]
      .replace(/\\"/g, '"')
      .replace(/\\n/g, '\n')
      .replace(/\\\\/g, '\\');
  }
  return props;
}

const entityPattern = /^:([A-Za-z0-9_]+)\s+a\s+owl:NamedIndividual,\s*:(PlantFeature|Plant)\s*;([\s\S]*?)(?=^:[A-Za-z0-9_]+\s+a\s+owl:NamedIndividual|(?![\s\S]))/gm;

for (const match of ttl.matchAll(entityPattern)) {
  const [, id, type, body] = match;
  const block = `:${id} a owl:NamedIndividual, :${type} ;${body}`;
  if (type === 'PlantFeature') {
    features.set(id, readProps(block));
  } else {
    const props = readProps(block);
    const featureId = block.match(/:hasFeature\s+:([A-Za-z0-9_]+)/)?.[1];
    if (props.plantName && featureId) plants.push({ id, featureId, name: props.plantName, scientificName: props.plantKind || '' });
  }
}

for (const match of ttl.matchAll(/:([A-Za-z0-9_]+)\s+:fruitColor\s+"([^"]+)"\s*\./g)) {
  const current = features.get(match[1]) || {};
  current.fruitColor = match[2];
  features.set(match[1], current);
}

const result = plants
  .map((plant) => ({ ...plant, ...(features.get(plant.featureId) || {}) }))
  .filter((plant) => plant.name)
  .sort((a, b) => a.name.localeCompare(b.name, 'ru'));

fs.writeFileSync(outPath, `window.PLANTS = ${JSON.stringify(result, null, 2)};\n`, 'utf8');
console.log(`Создано ${result.length} карточек растений: ${outPath}`);

