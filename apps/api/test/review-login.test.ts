import { describe, expect, it } from 'vitest';
import { makeClient, device, BACKUP_KEY } from './helpers';

const env = { REVIEW_LOGINS: '01099990001:482913' };
const HOUR = 3_600_000;

describe('store reviewer sign-in', () => {
  it('accepts the review code in the password field, never locks, and starts a new account', async () => {
    const c = makeClient(undefined, {}, env);
    // Wrong passwords first (what got the reviewer locked out): no lockout for the reviewer number.
    for (let i = 0; i < 8; i++) await c.call('POST', '/v1/auth/password/login', { phone: '01099990001', password: 'wrong-pass', device: device() });
    const r = await c.call('POST', '/v1/auth/password/login', { phone: '01099990001', password: '482913', device: device() });
    expect(r.status).toBe(200);
    expect(r.json.businesses).toEqual([]);
    // The code is not a password for any other number.
    const other = await c.call('POST', '/v1/auth/password/login', { phone: '01099990002', password: '482913', device: device() });
    expect(other.status).toBe(401);
  });

  it('resets an idle reviewer account so the next reviewer starts fresh; an active one is kept', async () => {
    const c = makeClient(undefined, {}, env);
    const a = await c.call('POST', '/v1/auth/password/login', { phone: '01099990001', password: '482913', device: device() });
    const h = { Authorization: `Bearer ${a.json.accessToken}` };
    expect((await c.call('POST', '/v1/businesses', { name: 'Demo', country: 'EG', type: 'shop', vatRegistered: false, backupKey: BACKUP_KEY, device: device() }, h)).status).toBe(201);
    c.advance(10 * 60_000);
    const again = await c.call('POST', '/v1/auth/password/login', { phone: '01099990001', password: '482913', device: device('install-0009') });
    expect(again.json.businesses).toHaveLength(1);
    c.advance(3 * HOUR);
    const fresh = await c.call('POST', '/v1/auth/password/login', { phone: '01099990001', password: '482913', device: device('install-0010') });
    expect(fresh.status).toBe(200);
    expect(fresh.json.businesses).toEqual([]);
  });
});
