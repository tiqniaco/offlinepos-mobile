/**
 * Store-reviewer numbers (REVIEW_LOGINS): reviewers sign in on fresh devices, at any time, by whichever screen they
 * pick. So for these numbers only:
 * - the review code also works as the password (they type it into the password field), with no lockout;
 * - an account idle for REVIEW_IDLE_MS is reset before sign-in, so every review starts as a brand-new owner instead
 *   of landing in "move your shop to this phone" flows meant for real owners.
 * Their accounts hold demo shops only.
 */
import type { Env } from '../env';
import { reviewCode } from '../otp/service';
import { deleteAccount } from './delete';

export const REVIEW_IDLE_MS = 2 * 3_600_000;

export async function resetIdleReviewAccount(env: Env, phone: string, now: number): Promise<boolean> {
  if (!reviewCode(env, phone)) return false;
  const acc = await env.DB.prepare(
    `SELECT a.id AS id,
            MAX(COALESCE(a.last_login_at, a.created_at), COALESCE((SELECT MAX(s.last_used_at) FROM sessions s WHERE s.account_id = a.id), 0)) AS last
     FROM accounts a WHERE a.phone = ?1`,
  )
    .bind(phone)
    .first<{ id: string; last: number }>();
  if (!acc || now - acc.last < REVIEW_IDLE_MS) return false;
  await deleteAccount(env, acc.id);
  return true;
}

/** True when `password` is the review code of this reviewer number. */
export function isReviewPassword(env: Env, phone: string, password: string): boolean {
  const code = reviewCode(env, phone);
  return !!code && password === code;
}
