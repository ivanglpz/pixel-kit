import { publicReadRoute } from "@/db/middleware/route";
import { readGuestTemplate } from "@/db/guestTemplate";
import type { SerializedProject } from "@/editor/document";
import { PRIVATE_NO_STORE_CACHE_CONTROL } from "@/utils/cache-control";
import { reportError } from "@/utils/report-error";

export default publicReadRoute<{ name: string; document: SerializedProject }>({
  action: "reading the guest template",
  handle: async (_req, res) => {
    const read = await readGuestTemplate();
    if (read.kind === "unreadable") {
      reportError("The guest template couldn't be read");
      res.setHeader("Cache-Control", PRIVATE_NO_STORE_CACHE_CONTROL);
      return res.status(500).json({ error: "Internal Server Error" });
    }
    res.setHeader("Cache-Control", read.cacheControl);
    return read.kind === "missing"
      ? res.status(404).json({ error: read.error })
      : res.status(200).json({ name: read.name, document: read.document });
  },
});
