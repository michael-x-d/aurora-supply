import { readJson } from './db.js';

export async function getAllProducts() {
  return readJson('products.json');
}

// Reads and parses the catalog on every call.
export async function getProductById(id) {
  const all = await readJson('products.json');
  return all.find((p) => p.id === id) || null;
}

export async function getProductBySlug(slug) {
  const all = await readJson('products.json');
  return all.find((p) => p.slug === slug) || null;
}
