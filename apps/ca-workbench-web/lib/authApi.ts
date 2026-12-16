import type { SessionUser } from "./session.ts";
import { call } from "./tallyApi.ts";
export interface DemoAccount { role: string; username: string; password: string }
export interface DemoInfo { enabled: boolean; label?: string; accounts?: DemoAccount[]; username?: string; password?: string }
export interface Session { token: string; expires_in_s: number; user: SessionUser }
/** A password sign-in returns a session, or (with two-step sign-in on) a short-lived challenge for the authenticator code. */
export type LoginResult = Session | { mfa_required: true; mfa_token: string; expires_in_s: number };
export interface MfaStatus { enabled: boolean; required: boolean; recovery_left: number }
export const needsCode = (r: LoginResult): r is Extract<LoginResult, { mfa_required: true }> => "mfa_required" in r && r.mfa_required === true;
const post = <T>(path: string, body: unknown, token?: string) => call<T>(path, { method: "POST", body, token });
export const authApi = {
  /** Whether the server offers the one-click demo account, and what to fill in. */
  demoInfo: () => call<DemoInfo>("auth/demo-info"),
  login: (username: string, password: string) => post<LoginResult>("auth/login", { username, password }),
  loginWithCode: (mfa_token: string, code: string) => post<Session>("auth/login/mfa", { mfa_token, code }),
  loginWithRecovery: (mfa_token: string, recovery_code: string) => post<Session>("auth/login/mfa", { mfa_token, recovery_code }),
  mfaStatus: (token: string) => call<MfaStatus>("auth/mfa", { token }),
  mfaEnroll: (token: string) => post<{ secret: string; otpauth_uri: string }>("auth/mfa/enroll", {}, token),
  mfaConfirm: (token: string, code: string) => post<Session & { recovery_codes: string[] }>("auth/mfa/confirm", { code }, token),
  mfaDisable: (token: string, code: string) => post<{ enabled: false }>("auth/mfa/disable", { code }, token),
};
