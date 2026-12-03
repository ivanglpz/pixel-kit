import { publicReadRoute } from "@/db/middleware/route";
import { sendCard } from "@/db/ogCardReply";
import { organizationCardPlan } from "@/db/ogCards";
import { renderOrganizationCard } from "@/editor/server-raster";
import { sanitizeInput } from "@/utils/sanitize";

export default publicReadRoute<unknown>({
  action: "rendering the organization card",
  serverMessage: "Error rendering organization card",
  handle: async (req, res) => {
    const { slug, v, locale } = sanitizeInput(req.query);
    const reply = await organizationCardPlan(slug, {
      version: v,
      localeParam: locale,
    });
    await sendCard(res, reply, renderOrganizationCard);
  },
});
