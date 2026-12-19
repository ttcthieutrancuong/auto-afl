import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { getTokenEncryptionKey } from '@/lib/tiktok-shop/config';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

export function encryptSecret(value: string): string {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, getTokenEncryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(value, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return [iv, authTag, encrypted]
    .map((part) => part.toString('base64url'))
    .join('.');
}

export function decryptSecret(payload: string): string {
  const [ivEncoded, authTagEncoded, encryptedEncoded] = payload.split('.');

  if (!ivEncoded || !authTagEncoded || !encryptedEncoded) {
    throw new Error('Encrypted secret has an invalid format.');
  }

  const iv = Buffer.from(ivEncoded, 'base64url');
  const authTag = Buffer.from(authTagEncoded, 'base64url');
  const encrypted = Buffer.from(encryptedEncoded, 'base64url');

  if (iv.length !== IV_LENGTH || authTag.length !== AUTH_TAG_LENGTH) {
    throw new Error('Encrypted secret has invalid cryptographic parameters.');
  }

  const decipher = createDecipheriv(ALGORITHM, getTokenEncryptionKey(), iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString(
    'utf8',
  );
}
