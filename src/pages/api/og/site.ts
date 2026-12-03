import { publicReadRoute } from "@/db/middleware/route";
import { sendCard } from "@/db/ogCardReply";
import { siteCardPlan } from "@/db/ogCards";
import { renderSiteCard } from "@/editor/server-raster";
import { sanitizeInput } from "@/utils/sanitize";

export default publicReadRoute<unknown>({
  action: "rendering the site card",
  serverMessage: "Error rendering site card",
  handle: async (req, res) => {
    const { v, locale } = sanitizeInput(req.query);
    const plan = await siteCardPlan({ version: v, localeParam: locale });
    await sendCard(res, plan, renderSiteCard);
  },
});
