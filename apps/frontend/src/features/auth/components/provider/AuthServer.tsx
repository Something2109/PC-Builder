import { Tokens } from "@pc-builder/shared/API";
import { JwtPayload } from "@pc-builder/shared/user";
import { cookies } from "next/headers";

import { getBackendUrl } from "@/utils/api";

/**
 * The cookie header to forward the user's access token in a server side backend request.
 * @returns The headers, empty when the user is not logged in.
 */
export async function authHeaders(): Promise<Record<string, string>> {
  const cookie = await cookies();
  const authCookie = cookie.get(Tokens.ACCESS);

  return authCookie?.value ? { Cookie: `${Tokens.ACCESS}=${authCookie.value}` } : {};
}

export async function verifyToken(): Promise<JwtPayload | null> {
  const cookie = await cookies();
  const authCookie = cookie.get(Tokens.ACCESS);

  if (!authCookie || !authCookie.value) return null;

  try {
    const apiResponse = await fetch(getBackendUrl("/api/auth/me"), {
      method: "GET",
      headers: {
        Cookie: `${Tokens.ACCESS}=${authCookie.value}`,
      },
    });

    if (apiResponse.ok) {
      const data = (await apiResponse.json()) as { user: JwtPayload | null };
      return data.user;
    }
  } catch (err) {
    console.error("Token verification failed:", err);
  }

  return null;
}
