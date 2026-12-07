import { HttpException, HttpStatus } from "@nestjs/common";

const MAX_FAILED_LOGINS = 5;
const LOGIN_COOLDOWN_MS = 15 * 60 * 1000;
const MAX_UNKNOWN_NAMES = 10_000;

export interface LoginState {
  failedLoginAttempts: number;
  loginLockedUntil: Date | null;
}

/** The state after one password check of a login that is not locked. An ended lock restarts the count. */
export function nextLoginState(state: LoginState, matches: boolean, now: number): LoginState {
  const previousFailures = state.loginLockedUntil ? 0 : state.failedLoginAttempts;
  const failedLoginAttempts = matches ? 0 : previousFailures + 1;
  const loginLockedUntil =
    failedLoginAttempts >= MAX_FAILED_LOGINS ? new Date(now + LOGIN_COOLDOWN_MS) : null;
  return { failedLoginAttempts, loginLockedUntil };
}

/** 429 with the seconds of the lock. It carries no word about the account. */
export class LoginLockedException extends HttpException {
  constructor(readonly retryAfterSeconds: number) {
    super(`Too many failed attempts. Try again in ${retryAfterSeconds} seconds.`, HttpStatus.TOO_MANY_REQUESTS);
  }
}

/**
 * Login names with no account lock the same way, so the lock answer does not tell which
 * names exist. In the memory of this process, with a limit: a restart forgets them.
 */
export class UnknownNameLocks {
  private readonly states = new Map<string, LoginState>();

  constructor(private readonly maxNames = MAX_UNKNOWN_NAMES) {}

  /** Counts one failed login of the name. Answers the end of its lock, or null. */
  fail(name: string, now: number): Date | null {
    const found = this.states.get(name);
    if (found?.loginLockedUntil && found.loginLockedUntil.getTime() > now) return found.loginLockedUntil;

    const next = nextLoginState(found ?? { failedLoginAttempts: 0, loginLockedUntil: null }, false, now);
    this.states.delete(name);
    const [oldest] = this.states.keys();
    if (oldest !== undefined && this.states.size >= this.maxNames) this.states.delete(oldest);
    this.states.set(name, next);
    return next.loginLockedUntil;
  }
}
