import { createRendererHost } from "./host";
import type { FromWorkerMessage, ToWorkerMessage } from "./protocol";

const host = createRendererHost((message: FromWorkerMessage) =>
  self.postMessage(message),
);

self.addEventListener("message", (event: MessageEvent<ToWorkerMessage>) =>
  host.handle(event.data),
);
