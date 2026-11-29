import { callPortalAction } from "@/lib/portal-api";
import { usernameLoginSchema } from "@/lib/portal-actions";

export type UsernameLoginResult =
  | { ok: true; access_token: string; refresh_token: string }
  | { ok: false; error: string };

/** Teachers may sign in with their username. The email is resolved by the secure server. */
export function signInWithUsername(args: { data: unknown }): Promise<UsernameLoginResult> {
  const data = usernameLoginSchema.parse(args.data);
  return callPortalAction<UsernameLoginResult>("signInWithUsername", data, false);
}
