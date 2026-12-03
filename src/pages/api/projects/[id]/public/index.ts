import { publicReadRoute } from "@/db/middleware/route";
import { findPublicProjectIndex } from "@/db/publicProjects";
import {
  PRIVATE_NO_STORE_CACHE_CONTROL,
  PUBLIC_SHORT_CACHE_CONTROL,
} from "@/utils/cache-control";
import type { PublicProjectIndex } from "@/domain/public-project";
import { reportError } from "@/utils/report-error";
import { sanitizeInput } from "@/utils/sanitize";
import { createServerTiming } from "@/utils/server-timing";

export default publicReadRoute<{ data: PublicProjectIndex }>({
  action: "reading the public project index",
  handle: async (req, res) => {
    const { id } = sanitizeInput(req.query);
    if (typeof id !== "string") {
      return res.status(400).json({ error: "Missing or invalid project id" });
    }

    const read = await findPublicProjectIndex(id, createServerTiming(res));
    if (read.kind === "unreadable") {
      reportError("The public project index couldn't be read");
      res.setHeader("Cache-Control", PRIVATE_NO_STORE_CACHE_CONTROL);
      return res.status(500).json({ error: "Internal Server Error" });
    }
    res.setHeader("Cache-Control", PUBLIC_SHORT_CACHE_CONTROL);
    return read.kind === "not-found"
      ? res.status(404).json({ error: "Public project not found" })
      : res.status(200).json({ data: read.index });
  },
});
