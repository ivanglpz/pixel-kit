import { rule } from "./context-menu-fixed-style.mjs";
import { makeTester } from "./_rule-tester.mjs";

const tester = await makeTester();

tester.run("context-menu-fixed-style", rule, {
  valid: [{ code: "const a = <ContextMenuItem>x</ContextMenuItem>;" }],
  invalid: [
    { code: "const a = <ContextMenuItem className=\"text-xs\">x</ContextMenuItem>;", errors: [{ messageId: "violation" }] },
  ],
});
