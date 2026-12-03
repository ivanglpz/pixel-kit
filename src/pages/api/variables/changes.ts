import {
  authedRoute,
  REASONED_FAILURES,
  type ReasonedFailure,
} from "@/db/middleware/route";
import { saveVariableChanges } from "@/db/variablesRequest";
import type { VariableCollection } from "@/editor/variables";

export default authedRoute<
  { readonly collection: VariableCollection },
  ReasonedFailure & { readonly index?: number }
>({
  method: "PATCH",
  action: "saving variable changes",
  failures: REASONED_FAILURES,
  handle: async (req, res) => {
    const reply = await saveVariableChanges(req.userId, req.body);
    return res.status(reply.status).json(reply.body);
  },
});
