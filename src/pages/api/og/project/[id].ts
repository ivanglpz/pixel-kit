import { publicReadRoute } from "@/db/middleware/route";
import { sendCard } from "@/db/ogCardReply";
import { projectCardPlan } from "@/db/ogCards";
import { renderProjectCard } from "@/editor/server-raster";
import { sanitizeInput } from "@/utils/sanitize";

export default publicReadRoute<unknown>({
  action: "rendering the project card",
  serverMessage: "Error rendering project card",
  handle: async (req, res) => {
    const { id, v, locale } = sanitizeInput(req.query);
    const reply = await projectCardPlan(id, {
      version: v,
      localeParam: locale,
    });
    await sendCard(res, reply, renderProjectCard);
  },
});
