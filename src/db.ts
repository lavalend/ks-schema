import { get, set } from 'idb-keyval';

// Изменили на v2, чтобы приложение забыло старые демо-данные
const KEY = 'ks-schema-v2';

export interface Persisted {
  nodes: any[];
  edges: any[];
  customLines?: { x: number; y: number }[][]; // Добавили линии карандаша
  updatedAt: number;
}

export async function loadSchema(): Promise<Persisted | undefined> {
  return get(KEY);
}

export async function saveSchema(schema: { nodes: any[]; edges: any[]; customLines: { x: number; y: number }[][] }) {
  await set(KEY, { ...schema, updatedAt: Date.now() });
}