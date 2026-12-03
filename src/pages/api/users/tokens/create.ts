import { createToken } from "@/db/accessTokens";
import { authedRoute } from "@/db/middleware/route";
import {
  validateTokenName,
  type CreatedAccessToken,
} from "@/domain/access-tokens";
import { sanitizeInput } from "@/utils/sanitize";

type TokenBody =
  | { data: CreatedAccessToken }
  | { error: string; limit: number }
  | { error: string };

export default authedRoute<TokenBody>({
  method: "POST",
  action: "creating an access token",
  handle: async (req, res) => {
    const { name } = sanitizeInput(req.body ?? {});
    const nameError =
      typeof name === "string"
        ? validateTokenName(name)
        : "Invalid or missing name";
    if (typeof name !== "string" || nameError !== null) {
      return res.status(400).json({ error: nameError ?? "Invalid name" });
    }

    const result = await createToken(req.userId, name);
    if (result.kind === "limit-reached") {
      return res
        .status(409)
        .json({ error: "Token limit reached", limit: result.limit });
    }
    res.setHeader("Cache-Control", "no-store");
    return res.status(201).json({ data: result.token });
  },
});
