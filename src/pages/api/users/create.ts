import type { NextApiRequest, NextApiResponse } from "next";
import { DB_CONNECT } from "@/db/mongodb";
import { UserSchema } from "@/db/schemas/users";
import { createAccount } from "@/db/accountCreation";
import { signToken } from "@/db/userAccount";
import { sanitizeInput } from "../../../utils/sanitize";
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
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { email, password, fullName } = sanitizeInput(req.body);

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    typeof fullName !== "string" ||
    !email ||
    !password ||
    !fullName
  ) {
    return res
      .status(400)
      .json({ error: "Email, fullName and password are required" });
  }

  try {
    await DB_CONNECT();

    const existingUser = await UserSchema.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: "User already exists" });
    }

    const newUser = await createAccount({
      email,
      password,
      fullName,
      photoUrl: null,
      oauthAccount: null,
    });
    const token = signToken(newUser);

    return res.status(201).json({
      message: "User registered successfully",
      token,
    });
  } catch (error) {
    console.error("Error while registering user:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}
