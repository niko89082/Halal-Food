import { randomBytes, createHash } from 'node:crypto';

const API_KEY_PREFIX = 'warden_';

export function generateApiKey(): string {
  const random = randomBytes(32).toString('hex');
  return `${API_KEY_PREFIX}${random}`;
}

export function hashApiKey(key: string): string {
  return createHash('sha256').update(key).digest('hex');
}

export function verifyApiKey(key: string, hash: string): boolean {
  const computed = hashApiKey(key);
  return computed === hash;
}
