import { readServiceEnv } from "@/config/services";
import { enabledOAuthProviders, type OAuthProvider } from "@/domain/oauth";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { readonly providers: OAuthProvider[] }
  | { readonly error: string };

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  return res
    .status(200)
    .json({ providers: enabledOAuthProviders(readServiceEnv()) });
}
