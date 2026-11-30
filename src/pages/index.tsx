import {
  HomeCta,
  HomeFeatures,
  HomeFooter,
  HomeHeader,
  HomeHero,
  HomeLearn,
  HomeMcp,
  HomeShare,
  HomeShowcase,
  HomeTeams,
  HomeWorkflow,
} from "@/features/marketing";
import { Seo } from "@/components/seo";
import { toLocale } from "@/i18n/config";
import { SITE_URL, websiteJsonLd } from "@/config/seo";
import { useRouter } from "next/router";
import type { NextPageWithLayout } from "@/pages/_app";
import { MotionConfig } from "framer-motion";
import { useTranslations } from "next-intl";

const HomePage: NextPageWithLayout = () => {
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
};
HomePage.layout = "Default";

export default HomePage;
