import { authedRoute } from "@/db/middleware/route";
import { sendVerifiedProjectPage } from "@/db/projectPages";
import { readPrivateProjectPage } from "@/db/projectPagesRequest";
import type { WirePagePayload } from "@/editor/document";
import { PRIVATE_NO_STORE_CACHE_CONTROL } from "@/utils/cache-control";
import { createServerTiming } from "@/utils/server-timing";

type PageFailure = { error: string; rev?: number };

export default authedRoute<{ data: WirePagePayload }, PageFailure>({
  method: "GET",
  action: "fetching the project page",
  failures: {
    methodNotAllowed: { error: "Method not allowed" },
    serverError: { error: "Internal Server Error" },
  },
  handle: async (req, res) => {
    res.setHeader("Cache-Control", PRIVATE_NO_STORE_CACHE_CONTROL);
    const reply = await readPrivateProjectPage(
      req.userId,
      { id: req.query.id, pageId: req.query.pageId, rev: req.query.rev },
      createServerTiming(res),
    );
    if (reply.kind === "fail") {
      return res
        .status(reply.status)
        .json(
          reply.rev === undefined
            ? { error: reply.error }
            : { error: reply.error, rev: reply.rev },
        );
    }
    return sendVerifiedProjectPage(res, reply.page);
  },
});
