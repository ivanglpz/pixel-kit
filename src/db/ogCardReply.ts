import {
  OG_CARD_CACHE_CONTROL,
  OG_REDIRECT_CACHE_CONTROL,
  PUBLIC_MISSING_CACHE_CONTROL,
} from "@/utils/cache-control";
import type { NextApiResponse } from "next";

export type CardPlan<Input> =
  | { readonly kind: "render"; readonly input: Input }
  | { readonly kind: "redirect"; readonly to: string }
  | { readonly kind: "invalid"; readonly error: string }
  | { readonly kind: "missing"; readonly error: string };

export async function sendCard<Input>(
  res: NextApiResponse,
  reply: CardPlan<Input>,
  render: (input: Input) => Promise<Buffer>,
): Promise<void> {
  switch (reply.kind) {
    case "invalid":
      res.status(400).json({ error: reply.error });
      return;
    case "missing":
      res.setHeader("Cache-Control", PUBLIC_MISSING_CACHE_CONTROL);
      res.status(404).json({ error: reply.error });
      return;
    case "redirect":
      res.setHeader("Cache-Control", OG_REDIRECT_CACHE_CONTROL);
      res.redirect(307, reply.to);
      return;
    case "render": {
      const png = await render(reply.input);
      res.setHeader("Content-Type", "image/png");
      res.setHeader("Content-Length", png.length);
      res.setHeader("Cache-Control", OG_CARD_CACHE_CONTROL);
      res.status(200).send(png);
    }
  }
}
