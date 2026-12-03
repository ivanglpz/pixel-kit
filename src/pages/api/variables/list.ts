import {
  authedRoute,
  REASONED_FAILURES,
  type ReasonedFailure,
} from "@/db/middleware/route";
import { listVariables } from "@/db/variablesRequest";
import type { VariableCollection } from "@/editor/variables";

export default authedRoute<
  { readonly collections: readonly VariableCollection[] },
  ReasonedFailure
>({
  method: "GET",
  action: "listing variables",
  failures: REASONED_FAILURES,
  handle: async (req, res) => {
    const reply = await listVariables(req.userId, req.query.organizationId);
    return res.status(reply.status).json(reply.body);
  },
});
