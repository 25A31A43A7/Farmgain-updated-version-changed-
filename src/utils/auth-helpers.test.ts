import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeMobile,
  hashPassword,
  verifyPassword,
  generateDemoOtp,
  generateSessionToken,
  sanitizeUser,
} from './auth-helpers.ts';

test('normalizeMobile validates 10-digit and +91 Indian mobile numbers', () => {
  assert.equal(normalizeMobile('9848000111'), '9848000111');
  assert.equal(normalizeMobile('+91 98480 00111'), '9848000111');
  assert.equal(normalizeMobile('12345'), null);
  assert.equal(normalizeMobile('5123456789'), null);
});

test('hashPassword and verifyPassword securely validate passwords', () => {
  const hash = hashPassword('farmer123');
  assert.ok(hash.includes(':'));
  assert.equal(verifyPassword('farmer123', hash), true);
  assert.equal(verifyPassword('wrongpass', hash), false);
  assert.equal(verifyPassword('farmer123', null), false);
});

test('generateDemoOtp creates a 6-digit numeric code', () => {
  for (let i = 0; i < 10; i++) {
    const code = generateDemoOtp();
    assert.match(code, /^\d{6}$/);
  }
});

test('generateSessionToken produces unique token and hash', () => {
  const a = generateSessionToken();
  const b = generateSessionToken();
  assert.notEqual(a.token, b.token);
  assert.notEqual(a.tokenHash, b.tokenHash);
  assert.equal(a.token.length, 64);
});

test('sanitizeUser strips passwordHash from API payloads', () => {
  const safe = sanitizeUser({ id: 1, fullName: 'Ramesh', passwordHash: 'secret:hash' });
  assert.equal('passwordHash' in safe, false);
  assert.equal(safe.fullName, 'Ramesh');
});
