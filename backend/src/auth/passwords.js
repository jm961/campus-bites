import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const deriveKey = promisify(scrypt);
const saltBytes = 16;
const keyBytes = 32;
const hashVersion = 'scrypt-v1';
// OWASP Password Storage guidance lists N=2^15, r=8, p=3 as a 32 MiB scrypt option.
// https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#scrypt
const work = { N: 32_768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

function serialize(salt, hash) {
  return `${hashVersion}$${salt.toString('base64url')}$${hash.toString('base64url')}`;
}

// Unknown emails still run the same work factor as known emails.
export const dummyPasswordHash = serialize(Buffer.alloc(saltBytes), Buffer.alloc(keyBytes));

export async function hashPassword(password) {
  const salt = randomBytes(saltBytes);
  const hash = await deriveKey(password, salt, keyBytes, work);
  return serialize(salt, hash);
}

export async function verifyPassword(password, storedHash) {
  const [version, encodedSalt, encodedHash, extra] = storedHash.split('$');
  if (version !== hashVersion || extra !== undefined
    || !/^[A-Za-z0-9_-]{22}$/.test(encodedSalt) || !/^[A-Za-z0-9_-]{43}$/.test(encodedHash)) {
    return false;
  }

  const salt = Buffer.from(encodedSalt, 'base64url');
  const storedKey = Buffer.from(encodedHash, 'base64url');
  const key = await deriveKey(password, salt, keyBytes, work);
  return timingSafeEqual(key, storedKey);
}
