import { withAuth } from "@/db/middleware/auth";
import { unlinkOAuthAccount } from "@/db/oauthAccounts";
import type { AccountProfile } from "@/db/userAccount";
import { isOAuthProvider } from "@/utils/oauth";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { readonly user: AccountProfile }
  | { readonly error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "DELETE") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  const provider = req.query.provider;
  if (!isOAuthProvider(provider)) {
    return res.status(404).json({ error: "Provider not found" });
  }

  try {
    const result = await unlinkOAuthAccount(req.userId, provider);
    if (result === null) {
      return res.status(404).json({ error: "User not found" });
    }
    switch (result.kind) {
      case "removed":
        return res.status(200).json({ user: result.user });
      case "not-connected":
        return res.status(404).json({ error: "not-connected" });
      case "last-provider":
        return res.status(409).json({ error: "last-provider" });
    }
  } catch (error) {
    console.error("Error while disconnecting the account:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
