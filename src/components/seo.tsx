import { DEFAULT_LOCALE, LOCALES, type Locale, toLocale } from "@/i18n/config";
import Head from "next/head";
import { useRouter } from "next/router";
import Script from "next/script";
import type { FC } from "react";

type Props = {
  title: string;
  description: string;
  url: string;
  image: string;
  content: string;
};

const googleAnalytics = `${process.env.NEXT_PUBLIC_GOOGLE_ANALYTIS}`;

const googleVerification = `${process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION}`;

const urlAnalytics = `https://www.googletagmanager.com/gtag/js?id=${googleAnalytics}`;

const OG_LOCALES = { en: "en_US", es: "es_ES" } as const satisfies Record<
  Locale,
  string
>;

function localizedUrl(url: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE) return url;
  const localized = new URL(url);
  localized.pathname = `/${locale}${localized.pathname === "/" ? "" : localized.pathname}`;
  return localized.toString();
}

export const SeoComponent: FC<Props> = ({
  title,
  content,
  description,
  url,
  image,
}) => {
  const router = useRouter();

  const locale = toLocale(router.locale);
  const canonicalUrl = localizedUrl(url, locale);
  const structuredData = JSON.stringify({
    "@context": "http://schema.org",
    "@type": "WebSite",
    name: title,
    url: canonicalUrl,
    description,
    image,
    inLanguage: locale,
  });

  return (
    <>
      <Script src={urlAnalytics} />
      <Script id="google-analytics">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());

          gtag('config', '${googleAnalytics}');
        `}
      </Script>
      <Head>
        <title>{title}</title>
        <meta charSet="UTF-8" />

        <link rel="icon" type="image/png" href={`/icon-pixel-kit.png`} />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta httpEquiv="Content-Type" content="text/html;charset=UTF-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=7" />
        <meta httpEquiv="X-UA-Compatible" content="ie=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="description" content={description} />
        <link rel="canonical" href={canonicalUrl} />
        {LOCALES.map((alternate) => (
          <link
            key={alternate}
            rel="alternate"
            hrefLang={alternate}
            href={localizedUrl(url, alternate)}
          />
        ))}
        <link rel="alternate" hrefLang="x-default" href={url} />
        <meta name="keywords" content={content} />
        <meta name="googlebot" content="index,follow" />
        <meta name="google-site-verification" content={googleVerification} />

        <meta property="og:locale" content={OG_LOCALES[locale]} />
        {LOCALES.filter((alternate) => alternate !== locale).map(
          (alternate) => (
            <meta
              key={alternate}
              property="og:locale:alternate"
              content={OG_LOCALES[alternate]}
            />
          ),
        )}
        <meta property="og:type" content="website" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:site_name" content={title} />
        <meta property="og:image" content={image} />
        <meta property="og:image:secure_url" content={image} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={title} />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:image" content={image} />

        <script type="application/ld+json">{structuredData}</script>
      </Head>
    </>
  );
};
