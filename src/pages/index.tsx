import { HomeCta } from "@/components/home/HomeCta";
import { HomeFeatures } from "@/components/home/HomeFeatures";
import { HomeFooter } from "@/components/home/HomeFooter";
import { HomeHeader } from "@/components/home/HomeHeader";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeMcp } from "@/components/home/HomeMcp";
import { HomeShare } from "@/components/home/HomeShare";
import { HomeShowcase } from "@/components/home/HomeShowcase";
import { HomeTeams } from "@/components/home/HomeTeams";
import { HomeWorkflow } from "@/components/home/HomeWorkflow";
import { SeoComponent } from "@/components/seo";
import type { NextPageWithLayout } from "@/pages/_app";
import { MotionConfig } from "framer-motion";

const SEO = {
  title: "Pixel Kit · A design editor your AI can use",
  keywords:
    "Pixel Kit, design editor, UI design, canvas, MCP server, AI design, Claude Code, Cursor, auto layout, export PNG, teams",
  description:
    "Pixel Kit is a free design editor that runs in your browser on its own fast canvas. Design by hand, or connect Claude Code, Codex or Cursor through MCP and let AI design on the canvas.",
} as const;

const HomePage: NextPageWithLayout = () => {
  return (
    <MotionConfig reducedMotion="user">
      <SeoComponent
        image="https://res.cloudinary.com/whil/image/upload/v1712288225/app/pixel-kit/images/qvx8i84doj1fgfemx2th.png"
        title={SEO.title}
        content={SEO.keywords}
        description={SEO.description}
        url="https://pixel-kit.vercel.app/"
      />
      <div className="min-h-dvh shrink-0 bg-background text-foreground select-text">
        <HomeHeader />
        <main id="main">
          <HomeHero />
          <HomeShowcase />
          <HomeMcp />
          <HomeFeatures />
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
