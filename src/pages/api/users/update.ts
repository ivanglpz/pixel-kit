import { withAuth } from "@/db/middleware/auth";
import type { AccountProfile } from "@/db/userAccount";
import { updateProfile } from "@/db/userAccount";
import { sanitizeInput } from "@/utils/sanitize";
import { validateFullName } from "@/domain/account";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { message: string; user: AccountProfile }
  | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "PUT") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { fullName } = sanitizeInput(req.body ?? {});
  if (typeof fullName !== "string") {
    return res.status(400).json({ error: "fullName is required" });
  }

  const trimmedName = fullName.trim();
  const nameError = validateFullName(trimmedName);
  if (nameError !== null) {
    return res.status(400).json({ error: nameError });
  }

  try {
    const user = await updateProfile(req.userId, trimmedName);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    return res
      .status(200)
      .json({ message: "Profile updated successfully", user });
  } catch (error) {
    console.error("Error while updating profile:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
