import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { Types } from "mongoose";
import type { NextApiRequest, NextApiResponse } from "next";
import { DB_CONNECT } from "@/db/mongodb";
import { copyTemplateProject } from "@/db/projectCopy";
import { Organization } from "@/db/schemas/organizations";
import { UserSchema } from "@/db/schemas/users";
import { DEFAULT_AVATAR_URL } from "@/db/userAccount";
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

    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const newUser = new UserSchema({
      email,
      password: hashedPassword,
      fullName,
      photoUrl: DEFAULT_AVATAR_URL,
    });

    await newUser.save();
    const org = await Organization.create({
      name: "My Organization",
      members: [
        {
          user: new Types.ObjectId(newUser?._id),
          role: "owner",
        },
      ],
    });

    const templateCopy = await copyTemplateProject({
      templateId: process.env.PROJECT_TEMPLATE!,
      organizationId: org._id,
      userId: newUser._id,
    });
    if (templateCopy.kind === "not-found") {
      console.error("Template project not found; new user starts empty");
    }
    const token = jwt.sign(
      {
        email: newUser.email,
        fullName: newUser.fullName,
        userId: newUser?._id?.toString(),
      },
      process.env.JWT_SECRET!,
      { expiresIn: "24h" },
    );

    return res.status(201).json({
      message: "User registered successfully",
      token,
    });
  } catch (error) {
    console.error("Error while registering user:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}
