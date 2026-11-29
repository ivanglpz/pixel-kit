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
import { Toaster } from "sonner";

export type LayoutKey = keyof typeof Layout;

export type NextPageWithLayout<P = object, IP = P> = NextPage<P, IP> & {
  layout?: LayoutKey;
};

type AppPropsWithLayout = AppProps & {
  Component: NextPageWithLayout;
};
const queryClient = new QueryClient();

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
          <Analytics />

          <Toaster richColors expand={true} className="z-[99999999999999]" />
          <LayoutProvider>
            <Component {...pageProps} />
          </LayoutProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>
  );
};

export default App;
