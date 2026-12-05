import { agentEditReply, type AgentEditBody } from "./agentEditRequest";
import { authedRoute } from "./middleware/route";

export const agentEditRoute = authedRoute<AgentEditBody>({
  method: "GET",
  action: "reading the last agent edit",
  handle: async (req, res) => {
    const reply = await agentEditReply({
      userId: req.userId,
      projectId: req.query.id,
      wantsUndo: req.query.undo === "1",
    });
    res.setHeader("Cache-Control", "no-store");
    return res.status(reply.status).json(reply.body);
  },
});
