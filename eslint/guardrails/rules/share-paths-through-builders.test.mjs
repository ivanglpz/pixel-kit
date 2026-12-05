import { rule } from "./share-paths-through-builders.mjs";
import { makeTester } from "./_rule-tester.mjs";

const tester = await makeTester();

tester.run("share-paths-through-builders", rule, {
  valid: [
    { code: "const url = projectSharePathOf(link);" },
    { code: "const url = `${origin}/app/${id}`;" },
  ],
  invalid: [
    {
      code: "const url = `/project/${id}`;",
      errors: [{ messageId: "violation" }],
    },
    {
      code: "const url = `/o/${slug}/project/${project}`;",
      errors: [{ messageId: "violation" }],
    },
    {
      code: 'const url = "/o/acme/project/landing";',
      errors: [{ messageId: "violation" }],
    },
  ],
});
