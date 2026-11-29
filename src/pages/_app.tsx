import { toLocale } from "@/i18n/config";
import { MESSAGES } from "@/i18n/messages";
import { Layout } from "@/layout/layouts";
import { PostHogErrorBoundary } from "@/components/PostHogErrorBoundary";
import "@/styles/globals.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Analytics } from "@vercel/analytics/react";
import type { NextPage } from "next";
import { NextIntlClientProvider } from "next-intl";
import { ThemeProvider } from "next-themes";
import type { AppProps } from "next/app";
import Head from "next/head";
import { useRouter } from "next/router";
import { Toaster } from "sonner";
import { SITE_NAME } from "@/utils/seo";

export type LayoutKey = keyof typeof Layout;

export type NextPageWithLayout<P = object, IP = P> = NextPage<P, IP> & {
  layout?: LayoutKey;
};

type AppPropsWithLayout = AppProps & {
  Component: NextPageWithLayout;
};
const queryClient = new QueryClient();

const THEME_COLORS = { light: "#ffffff", dark: "#121212" } as const;

const TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

const App = ({ Component, pageProps }: AppPropsWithLayout) => {
  const router = useRouter();

  const locale = toLocale(router.locale);
  const LayoutProvider =
    Layout[Component.layout ?? "Default"] || Layout.Default;

  return (
    <NextIntlClientProvider
      locale={locale}
      messages={MESSAGES[locale]}
      timeZone={TIME_ZONE}
    >
      <QueryClientProvider client={queryClient}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <Head>
            <meta
              key="viewport"
              name="viewport"
              content="width=device-width, initial-scale=1, viewport-fit=cover"
            />
            <link
              key="icon"
              rel="icon"
              type="image/png"
              href="/icon-pixel-kit.png"
            />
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
            <meta
              key="theme-color-light"
              name="theme-color"
              media="(prefers-color-scheme: light)"
              content={THEME_COLORS.light}
            />
            <meta
              key="theme-color-dark"
              name="theme-color"
              media="(prefers-color-scheme: dark)"
              content={THEME_COLORS.dark}
            />
            <meta
              key="format-detection"
              name="format-detection"
              content="telephone=no"
            />
          </Head>
          <Analytics />

          <Toaster richColors expand={true} className="z-[99999999999999]" />
          <PostHogErrorBoundary>
            <LayoutProvider>
              <Component {...pageProps} />
            </LayoutProvider>
          </PostHogErrorBoundary>
        </ThemeProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>
  );
};

export default App;
