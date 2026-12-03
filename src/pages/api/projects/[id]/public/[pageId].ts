import { publicReadRoute } from "@/db/middleware/route";
import { sendVerifiedProjectPage } from "@/db/projectPages";
import { findPublicPage } from "@/db/publicProjects";
import type { WirePagePayload } from "@/editor/document";
import {
  PRIVATE_NO_STORE_CACHE_CONTROL,
  PUBLIC_SHORT_CACHE_CONTROL,
} from "@/utils/cache-control";
import { parseRevParam, publicPagePath } from "@/domain/public-project";
import { reportError } from "@/utils/report-error";
import { sanitizeInput } from "@/utils/sanitize";
import { createServerTiming } from "@/utils/server-timing";

export default publicReadRoute<{ data: WirePagePayload }>({
  action: "reading the public project page",
  handle: async (req, res) => {
    const { id, pageId, rev } = sanitizeInput(req.query);
    if (typeof id !== "string" || typeof pageId !== "string") {
      return res
        .status(400)
        .json({ error: "Missing or invalid page parameters" });
    }

    const timing = createServerTiming(res);
    const read = await findPublicPage(id, pageId, parseRevParam(rev), timing);
    if (read.kind === "unreadable") {
      reportError("The public project page couldn't be read");
      res.setHeader("Cache-Control", PRIVATE_NO_STORE_CACHE_CONTROL);
      return res.status(500).json({ error: "Internal Server Error" });
    }
    res.setHeader("Cache-Control", PUBLIC_SHORT_CACHE_CONTROL);
    if (read.kind === "moved") {
      return res.redirect(307, publicPagePath(id, pageId, read.rev));
    }
    return read.kind === "not-found"
      ? res.status(404).json({ error: "Public page not found" })
      : sendVerifiedProjectPage(res, read.page);
  },
});
