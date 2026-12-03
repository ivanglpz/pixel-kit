import { authedRoute } from "@/db/middleware/route";
import {
  readProjectPages,
  type ProjectPagesBody,
} from "@/db/projectPagesRequest";
import { PRIVATE_NO_STORE_CACHE_CONTROL } from "@/utils/cache-control";
import { createServerTiming } from "@/utils/server-timing";

export default authedRoute<{ data: ProjectPagesBody }>({
  method: "GET",
  action: "fetching the project pages",
  handle: async (req, res) => {
    const reply = await readProjectPages(
      req.userId,
      req.query.id,
      createServerTiming(res),
    );
    if (reply.kind === "fail") {
      return res.status(reply.status).json({ error: reply.error });
    }
    res.setHeader("Cache-Control", PRIVATE_NO_STORE_CACHE_CONTROL);
    return res.status(200).json({ data: reply.data });
  },
});
