import { scryptSync, randomBytes, timingSafeEqual } from 'crypto';
import { getDb } from './db';

export interface AdminUser {
  id: number;
  username: string;
  password_hash: string;
  created_at: string;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [salt, hash] = stored.split(':');
    const hashBuffer = Buffer.from(hash, 'hex');
    const newHash = scryptSync(password, salt, 64);
    return timingSafeEqual(hashBuffer, newHash);
  } catch {
    return false;
  }
}

export function getAdminUser(username: string): AdminUser | null {
  const db = getDb();
  return db.prepare('SELECT * FROM admin_users WHERE username = ?').get(username) as AdminUser | null;
}

export function ensureAdminExists() {
  const db = getDb();
  const count = (db.prepare('SELECT COUNT(*) as n FROM admin_users').get() as { n: number }).n;
  if (count === 0) {
    db.prepare('INSERT INTO admin_users (username, password_hash) VALUES (?, ?)').run(
      'admin',
      hashPassword('admin123')
    );
  }
}
