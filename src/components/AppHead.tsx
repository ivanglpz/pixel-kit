import { SITE_NAME } from "@/config/seo";
import Head from "next/head";

const THEME_COLORS = { light: "#ffffff", dark: "#121212" } as const;

const THEME_METAS = [
  <meta
    key="theme-color-light"
    name="theme-color"
    media="(prefers-color-scheme: light)"
    content={THEME_COLORS.light}
  />,
  <meta
    key="theme-color-dark"
    name="theme-color"
    media="(prefers-color-scheme: dark)"
    content={THEME_COLORS.dark}
  />,
];

export function AppHead() {
  return (
    <Head>
      <meta
        key="viewport"
        name="viewport"
        content="width=device-width, initial-scale=1, viewport-fit=cover"
      />
      <link key="icon" rel="icon" type="image/png" href="/icon-pixel-kit.png" />
      <link
        key="apple-touch-icon"
        rel="apple-touch-icon"
        href="/icon-pixel-kit.png"
      />
      <meta
        key="application-name"
        name="application-name"
        content={SITE_NAME}
      />
      <meta
        key="apple-mobile-web-app-title"
        name="apple-mobile-web-app-title"
        content={SITE_NAME}
      />
      {THEME_METAS}
      <meta
        key="format-detection"
        name="format-detection"
        content="telephone=no"
      />
    </Head>
  );
}
