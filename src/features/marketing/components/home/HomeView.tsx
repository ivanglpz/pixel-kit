import { Seo } from "@/components/seo";
import { SITE_URL, websiteJsonLd } from "@/config/seo";
import { toLocale } from "@/i18n/config";
import { MotionConfig } from "framer-motion";
import { useTranslations } from "next-intl";
import { useRouter } from "next/router";
import { HomeCta } from "./HomeCta";
import { HomeFeatures } from "./HomeFeatures";
import { HomeFooter } from "./HomeFooter";
import { HomeHeader } from "./HomeHeader";
import { HomeHero } from "./HomeHero";
import { HomeLearn } from "./HomeLearn";
import { HomeMcp } from "./HomeMcp";
import { HomeShare } from "./HomeShare";
import { HomeShowcase } from "./HomeShowcase";
import { HomeTeams } from "./HomeTeams";
import { HomeWorkflow } from "./HomeWorkflow";

export function HomeView() {
  const t = useTranslations("landing.seo");
  const router = useRouter();
  const locale = toLocale(router.locale);

  return (
    <MotionConfig reducedMotion="user">
      <Seo
        title={t("title")}
        description={t("description")}
        keywords={t("keywords")}
        path="/"
        image={null}
        type="website"
        noindex={false}
        modifiedTime={null}
        structuredData={websiteJsonLd({
          description: t("description"),
          locale,
          siteUrl: SITE_URL,
        })}
      />
      <div className="min-h-dvh shrink-0 bg-background text-foreground select-text">
        <HomeHeader />
        <main id="main">
          <HomeHero />
          <HomeShowcase />
          <HomeMcp />
          <HomeFeatures />
          <HomeLearn />
          <HomeShare />
          <HomeWorkflow />
          <HomeTeams />
          <HomeCta />
        </main>
        <HomeFooter />
      </div>
    </MotionConfig>
  );
}
