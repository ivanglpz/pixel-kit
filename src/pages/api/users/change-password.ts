import { DB_CONNECT } from "@/db/mongodb";
import { UserSchema } from "@/db/schemas/users";
import { sanitizeInput } from "@/utils/sanitize";
import bcrypt from "bcrypt";
import jwt, { JsonWebTokenError } from "jsonwebtoken";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | {
      message: string;
    }
  | {
      error: string;
    }
  | {
      token: string;
      message: string;
    };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>
) {
  if (req.method !== "PUT") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { oldPassword, newPassword } = sanitizeInput(req.body);

  const token = req.headers.authorization;

  if (
    typeof token !== "string" ||
    typeof oldPassword !== "string" ||
    typeof newPassword !== "string" ||
    !token ||
    !oldPassword ||
    !newPassword
  ) {
    return res
      .status(400)
      .json({ error: "Token, oldPassword, and newPassword are required" });
  }

  if (newPassword.length < 8) {
    return res
      .status(400)
      .json({ error: "Password must be at least 8 characters long" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
      userId: string;
      email: string;
    };

    await DB_CONNECT();

    const user = await UserSchema.findById(decoded.userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const isPasswordValid = await bcrypt.compare(oldPassword, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ error: "Old password is incorrect" });
    }

    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

    user.password = hashedPassword;
    user.passwordUpdatedAt = new Date();
    await user.save();

    const newToken = jwt.sign(
      {
        userId: user._id.toString(),
        email: user.email,
      },
      process.env.JWT_SECRET!,
      { expiresIn: "1h" }
    );

    return res.status(200).json({
      message: "Password updated successfully",
      token: newToken,
    });
  } catch (error) {
    if (error instanceof JsonWebTokenError) {
      if (error.name === "JsonWebTokenError") {
        return res.status(401).json({ error: "Invalid token" });
      }
      if (error.name === "TokenExpiredError") {
        return res.status(401).json({ error: "Token has expired" });
      }
    }
    console.error("Error while updating password:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}
