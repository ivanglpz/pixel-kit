import { withAuth } from "@/db/middleware/auth";
import type { AccountProfile } from "@/db/userAccount";
import { findProfile } from "@/db/userAccount";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { message: string; user: AccountProfile }
  | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const user = await findProfile(req.userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    return res
      .status(200)
      .json({ message: "User retrieved successfully", user });
  } catch (error) {
    console.error("Error while loading the profile:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
