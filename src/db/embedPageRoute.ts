import type { WirePagePayload } from "@/editor/document";
import { PRIVATE_NO_STORE_CACHE_CONTROL } from "@/utils/cache-control";
import { reportError } from "@/utils/report-error";
import { readEmbedToken } from "./embedLinks";
import { findEmbedPage } from "./embedPages";
import { publicReadRoute } from "./middleware/route";

export const embedPageRoute = publicReadRoute<{ data: WirePagePayload }>({
  action: "reading the embedded page",
  handle: async (req, res) => {
    res.setHeader("Cache-Control", PRIVATE_NO_STORE_CACHE_CONTROL);
    const { token } = req.query;
    if (typeof token !== "string") {
      return res.status(404).json({ error: "Preview link not found" });
    }
    const link = readEmbedToken(token);
    if (link.kind === "expired") {
      return res.status(410).json({ error: "Preview link expired" });
    }
    if (link.kind === "invalid") {
      return res.status(404).json({ error: "Preview link not found" });
    }
    const read = await findEmbedPage(link.scope);
    if (read.kind === "not-found") {
      return res.status(404).json({ error: "Preview link not found" });
    }
    if (read.kind === "unreadable") {
      reportError("The embedded page couldn't be read");
      return res.status(500).json({ error: "Internal Server Error" });
    }
    if (read.kind === "unstable") {
      res.setHeader("Retry-After", "1");
      return res.status(503).json({ error: "The project is changing" });
    }
    return res
      .status(200)
      .json({ data: { rev: read.page.rev, document: read.page.document } });
  },
});
