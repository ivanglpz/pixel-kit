import { toLocale } from "@/i18n/config";
import { MESSAGES } from "@/i18n/messages";
import { Layout } from "@/layout/layouts";
import "@/styles/globals.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Analytics } from "@vercel/analytics/react";
import type { NextPage } from "next";
import { NextIntlClientProvider } from "next-intl";
import { ThemeProvider } from "next-themes";
import type { AppProps } from "next/app";
import { useRouter } from "next/router";
import { useInitAnalytics } from "@/hooks/useInitAnalytics";
import { Toaster } from "sonner";
import { AppHead } from "@/components/AppHead";
import { RouteProgress } from "@/components/RouteProgress";
import { TooltipProvider } from "@/components/ui/tooltip";

export type LayoutKey = keyof typeof Layout;

export type NextPageWithLayout<P = object, IP = P> = NextPage<P, IP> & {
  layout?: LayoutKey;
};

type AppPropsWithLayout = AppProps & {
  readonly Component: NextPageWithLayout;
};
const queryClient = new QueryClient();

const TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

const App = ({ Component, pageProps }: AppPropsWithLayout) => {
  const router = useRouter();

  const locale = toLocale(router.locale);
  const LayoutProvider =
    Layout[Component.layout ?? "Default"] || Layout.Default;

  useInitAnalytics();

  return (
    <NextIntlClientProvider
      locale={locale}
      messages={MESSAGES[locale]}
      timeZone={TIME_ZONE}
    >
      <QueryClientProvider client={queryClient}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <AppHead />
          <Analytics />
          <RouteProgress />

          <Toaster richColors expand={true} className="z-[99999999999999]" />
          <TooltipProvider>
            <LayoutProvider>
              <Component {...pageProps} />
            </LayoutProvider>
          </TooltipProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>
  );
};

export default App;
