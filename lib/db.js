import { promises as fs } from 'fs';
import path from 'path';

// The "database" is a set of JSON files under data/. Not how you'd ship a real
// shop — it's files so the workshop can demonstrate a PreToolUse hook that blocks
// the agent from writing to data/ and .env while the app itself still reads/writes
// them at runtime.
const DATA_DIR = path.join(process.cwd(), 'data');

export async function readJson(name) {
  const raw = await fs.readFile(path.join(DATA_DIR, name), 'utf8');
  return JSON.parse(raw);
}

export async function writeJson(name, value) {
  const file = path.join(DATA_DIR, name);
  await fs.writeFile(file, JSON.stringify(value, null, 2) + '\n', 'utf8');
}
