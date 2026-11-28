import { withAuth } from "@/db/middleware/auth";
import { changePassword } from "@/db/userAccount";
import { validateNewPassword } from "@/utils/account";
import { sanitizeInput } from "@/utils/sanitize";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData = { message: string; token: string } | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "PUT") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { oldPassword, newPassword } = sanitizeInput(req.body ?? {});
  if (
    typeof oldPassword !== "string" ||
    typeof newPassword !== "string" ||
    oldPassword === ""
  ) {
    return res
      .status(400)
      .json({ error: "oldPassword and newPassword are required" });
  }

  const passwordError = validateNewPassword(newPassword);
  if (passwordError !== null) {
    return res.status(400).json({ error: passwordError });
  }

  try {
    const result = await changePassword(req.userId, oldPassword, newPassword);
    if (result.kind === "not-found") {
      return res.status(404).json({ error: "User not found" });
    }
    if (result.kind === "wrong-password") {
      return res.status(400).json({ error: "Current password is incorrect" });
    }

    return res
      .status(200)
      .json({ message: "Password updated successfully", token: result.token });
  } catch (error) {
    console.error("Error while updating password:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
