import { getDb } from './db';
import type { Property, Neighborhood, Agent, SearchParams } from './types';

function parseProperty(row: Record<string, unknown>): Property {
  return {
    ...row,
    images: typeof row.images === 'string' ? JSON.parse(row.images) : [],
    features: typeof row.features === 'string' ? JSON.parse(row.features) : [],
  } as unknown as Property;
}

export function getProperties(params: SearchParams = {}): { properties: Property[]; total: number } {
  const db = getDb();
  const { type, property_type, neighborhood, min_price, max_price, bedrooms, q, page = 1, limit = 12 } = params;

  let where = ["p.status = 'disponível'"];
  const vals: unknown[] = [];

  if (type) { where.push('p.transaction_type = ?'); vals.push(type); }
  if (property_type) { where.push('p.property_type = ?'); vals.push(property_type); }
  if (neighborhood) { where.push('n.name = ?'); vals.push(neighborhood); }
  if (min_price) { where.push('p.price >= ?'); vals.push(min_price); }
  if (max_price) { where.push('p.price <= ?'); vals.push(max_price); }
  if (bedrooms) { where.push('p.bedrooms >= ?'); vals.push(bedrooms); }
  if (q) { where.push('(p.title LIKE ? OR p.description LIKE ? OR n.name LIKE ?)'); vals.push(`%${q}%`, `%${q}%`, `%${q}%`); }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const total = (db.prepare(`
    SELECT COUNT(*) as n FROM properties p
    LEFT JOIN neighborhoods n ON p.neighborhood_id = n.id
    ${whereClause}
  `).get(...vals) as { n: number }).n;

  const offset = (page - 1) * limit;
  const rows = db.prepare(`
    SELECT p.*, n.name as neighborhood_name
    FROM properties p
    LEFT JOIN neighborhoods n ON p.neighborhood_id = n.id
    ${whereClause}
    ORDER BY p.featured DESC, p.created_at DESC
    LIMIT ? OFFSET ?
  `).all(...vals, limit, offset) as Record<string, unknown>[];

  return { properties: rows.map(parseProperty), total };
}

export function getPropertyById(id: number): Property | null {
  const db = getDb();
  const row = db.prepare(`
    SELECT p.*, n.name as neighborhood_name,
      a.name as agent_name, a.email as agent_email, a.phone as agent_phone,
      a.photo_url as agent_photo_url, a.bio as agent_bio
    FROM properties p
    LEFT JOIN neighborhoods n ON p.neighborhood_id = n.id
    LEFT JOIN agents a ON p.agent_id = a.id
    WHERE p.id = ?
  `).get(id) as Record<string, unknown> | undefined;

  if (!row) return null;

  const property = parseProperty(row);

  if (row.agent_id && row.agent_name) {
    property.agent = {
      id: row.agent_id as number,
      name: row.agent_name as string,
      email: row.agent_email as string,
      phone: row.agent_phone as string,
      photo_url: row.agent_photo_url as string,
      bio: row.agent_bio as string,
    };
  }

  return property;
}

export function getFeaturedProperties(): Property[] {
  const db = getDb();
  const rows = db.prepare(`
    SELECT p.*, n.name as neighborhood_name
    FROM properties p
    LEFT JOIN neighborhoods n ON p.neighborhood_id = n.id
    WHERE p.featured = 1 AND p.status = 'disponível'
    ORDER BY CASE WHEN p.featured_order > 0 THEN p.featured_order ELSE 9999999 END ASC, p.created_at DESC
    LIMIT 6
  `).all() as Record<string, unknown>[];
  return rows.map(parseProperty);
}

export function getNeighborhoods(): Neighborhood[] {
  const db = getDb();
  return db.prepare(`
    SELECT n.*, COUNT(p.id) as property_count
    FROM neighborhoods n
    LEFT JOIN properties p ON p.neighborhood_id = n.id AND p.status = 'disponível'
    GROUP BY n.id
    ORDER BY property_count DESC
  `).all() as Neighborhood[];
}

export function getAgents(): Agent[] {
  const db = getDb();
  return db.prepare('SELECT * FROM agents ORDER BY name').all() as Agent[];
}

export function getAgentById(id: number): Agent | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM agents WHERE id = ?').get(id) as Agent | undefined;
  return row ?? null;
}

export function createInquiry(data: { property_id: number; name: string; email: string; phone?: string; message: string }): number {
  const db = getDb();
  const result = db.prepare(
    'INSERT INTO inquiries (property_id, name, email, phone, message) VALUES (?, ?, ?, ?, ?)'
  ).run(data.property_id, data.name, data.email, data.phone ?? null, data.message);
  return result.lastInsertRowid as number;
}

export function getInquiries(): Array<Record<string, unknown>> {
  const db = getDb();
  return db.prepare(`
    SELECT i.*, p.title as property_title
    FROM inquiries i
    LEFT JOIN properties p ON i.property_id = p.id
    ORDER BY i.created_at DESC
  `).all() as Array<Record<string, unknown>>;
}

export function getStats(): { total_properties: number; for_sale: number; for_rent: number; total_inquiries: number; total_agents: number } {
  const db = getDb();
  const props = db.prepare('SELECT COUNT(*) as n FROM properties').get() as { n: number };
  const sale = db.prepare("SELECT COUNT(*) as n FROM properties WHERE transaction_type = 'venda'").get() as { n: number };
  const rent = db.prepare("SELECT COUNT(*) as n FROM properties WHERE transaction_type = 'arrendamento'").get() as { n: number };
  const inq = db.prepare('SELECT COUNT(*) as n FROM inquiries').get() as { n: number };
  const agents = db.prepare('SELECT COUNT(*) as n FROM agents').get() as { n: number };
  return { total_properties: props.n, for_sale: sale.n, for_rent: rent.n, total_inquiries: inq.n, total_agents: agents.n };
}

export interface PropertyInput {
  title: string;
  description: string;
  price: number;
  price_currency: string;
  transaction_type: string;
  property_type: string;
  bedrooms: number;
  bathrooms: number;
  area: number;
  floor: number;
  total_floors: number;
  parking: number;
  address: string;
  neighborhood_id: number | null;
  images: string;
  features: string;
  status: string;
  featured: number;
  agent_id: number | null;
}

export function createProperty(data: PropertyInput): number {
  const db = getDb();
  const result = db.prepare(`
    INSERT INTO properties (title, description, price, price_currency, transaction_type, property_type,
      bedrooms, bathrooms, area, floor, total_floors, parking, address, neighborhood_id,
      images, features, status, featured, agent_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.title, data.description, data.price, data.price_currency, data.transaction_type, data.property_type,
    data.bedrooms, data.bathrooms, data.area, data.floor, data.total_floors, data.parking,
    data.address, data.neighborhood_id, data.images, data.features, data.status, data.featured, data.agent_id
  );
  return result.lastInsertRowid as number;
}

export function updateProperty(id: number, data: Partial<PropertyInput>): void {
  const db = getDb();
  const fields = Object.keys(data).map(k => `${k} = ?`).join(', ');
  const vals = [...Object.values(data), id];
  db.prepare(`UPDATE properties SET ${fields}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(...vals);
}

export function deleteProperty(id: number): void {
  const db = getDb();
  db.prepare('DELETE FROM properties WHERE id = ?').run(id);
}

export function createAgent(data: { name: string; email: string; phone: string; bio: string; photo_url: string }): number {
  const db = getDb();
  const result = db.prepare(
    'INSERT INTO agents (name, email, phone, bio, photo_url) VALUES (?, ?, ?, ?, ?)'
  ).run(data.name, data.email, data.phone, data.bio, data.photo_url);
  return result.lastInsertRowid as number;
}

export function updateAgent(id: number, data: Partial<{ name: string; email: string; phone: string; bio: string; photo_url: string }>): void {
  const db = getDb();
  const fields = Object.keys(data).map(k => `${k} = ?`).join(', ');
  db.prepare(`UPDATE agents SET ${fields} WHERE id = ?`).run(...Object.values(data), id);
}

export function deleteAgent(id: number): void {
  const db = getDb();
  db.prepare('UPDATE properties SET agent_id = NULL WHERE agent_id = ?').run(id);
  db.prepare('DELETE FROM agents WHERE id = ?').run(id);
}

export function getAllPropertiesAdmin(): Property[] {
  const db = getDb();
  const rows = db.prepare(`
    SELECT p.*, n.name as neighborhood_name
    FROM properties p
    LEFT JOIN neighborhoods n ON p.neighborhood_id = n.id
    ORDER BY
      p.featured DESC,
      CASE WHEN p.featured_order > 0 THEN p.featured_order ELSE 9999999 END ASC,
      p.title ASC
  `).all() as Record<string, unknown>[];
  return rows.map(parseProperty);
}

export function setFeatured(id: number, featured: 0 | 1): void {
  const db = getDb();
  db.prepare('UPDATE properties SET featured = ? WHERE id = ?').run(featured, id);
}

export function updateFeaturedOrder(ids: number[]): void {
  const db = getDb();
  const stmt = db.prepare('UPDATE properties SET featured_order = ? WHERE id = ?');
  const txn = db.transaction((list: number[]) => {
    list.forEach((id, i) => stmt.run(i + 1, id));
  });
  txn(ids);
}

export function getNeighborhoodById(id: number): Neighborhood | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM neighborhoods WHERE id = ?').get(id) as Neighborhood | undefined;
  return row ?? null;
}

export function createNeighborhood(data: { name: string; description: string; zone: string; district: string; image_url: string }): number {
  const db = getDb();
  const result = db.prepare(
    'INSERT INTO neighborhoods (name, description, zone, district, image_url) VALUES (?, ?, ?, ?, ?)'
  ).run(data.name, data.description, data.zone, data.district, data.image_url);
  return result.lastInsertRowid as number;
}

export function updateNeighborhood(id: number, data: { name: string; description: string; zone: string; district: string; image_url: string }): void {
  const db = getDb();
  db.prepare(
    'UPDATE neighborhoods SET name = ?, description = ?, zone = ?, district = ?, image_url = ? WHERE id = ?'
  ).run(data.name, data.description, data.zone, data.district, data.image_url, id);
}

export function deleteNeighborhood(id: number): void {
  const db = getDb();
  db.prepare('UPDATE properties SET neighborhood_id = NULL WHERE neighborhood_id = ?').run(id);
  db.prepare('DELETE FROM neighborhoods WHERE id = ?').run(id);
}

export function getSettings(): Record<string, string> {
  const db = getDb();
  const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
  return Object.fromEntries(rows.map(r => [r.key, r.value]));
}

export function updateSetting(key: string, value: string): void {
  const db = getDb();
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value);
}
