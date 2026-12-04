import { HeroBrandScreen } from "@/features/marketing/components/home/HeroBrandScreen";
import { HeroCoffeeScreen } from "@/features/marketing/components/home/HeroCoffeeScreen";
import { type HeroScreenProps } from "@/features/marketing/components/home/HeroLayers";
import { HeroMobileScreen } from "@/features/marketing/components/home/HeroMobileScreen";
import { useFitScale } from "@/features/marketing/hooks/useFitScale";
import {
  heroDesign,
  type HeroBeat,
  type HeroDesignId,
} from "@/features/marketing/utils/hero-script";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslations } from "next-intl";
import type { ComponentType, CSSProperties } from "react";

interface HeroCanvasProps {
  readonly beat: HeroBeat;
  readonly animated: boolean;
}

const SCREENS: Readonly<Record<HeroDesignId, ComponentType<HeroScreenProps>>> =
  {
    coffee: HeroCoffeeScreen,
    mobile: HeroMobileScreen,
    brand: HeroBrandScreen,
  };

const FRAME_RADIUS: Readonly<Record<HeroDesignId, string>> = {
  coffee: "6px",
  mobile: "44px",
  brand: "14px",
};

const FRAME_SHADOW: Readonly<Record<HeroDesignId, string>> = {
  coffee: "0 18px 50px -12px rgba(43, 29, 20, 0.28)",
  mobile:
    "0 0 0 7px #0B0C10, 0 0 0 8px rgba(255, 255, 255, 0.14), 0 28px 60px -12px rgba(0, 0, 0, 0.5)",
  brand: "0 18px 50px -12px rgba(30, 27, 75, 0.28)",
};

const FADE_IN = { opacity: 0, y: 8, scale: 0.98 } as const;
const FADE_SHOWN = { opacity: 1, y: 0, scale: 1 } as const;
const FADE_OUT = { opacity: 0, y: -8, scale: 0.98 } as const;
const FADE_TRANSITION = { duration: 0.35, ease: "easeOut" } as const;

function scaleStyle(scale: number | null): CSSProperties {
  return scale === null
    ? { opacity: 0 }
    : { scale, opacity: 1, transition: "scale 300ms ease-out" };
}

function Frame({ design, beat, animated }: HeroScreenProps) {
  const t = useTranslations("landing.mock");
  const Screen = SCREENS[design.id];

  return (
    <motion.div
      initial={animated ? FADE_IN : false}
      animate={FADE_SHOWN}
      exit={FADE_OUT}
      transition={FADE_TRANSITION}
      className="relative size-full"
    >
      <p className="absolute -top-6 left-0 text-sm whitespace-nowrap text-subtle">
        {t(`designs.${design.id}.layers.root`)}
      </p>
      <div
        className="relative size-full overflow-hidden"
        style={{
          backgroundColor: design.theme.surface,
          borderRadius: FRAME_RADIUS[design.id],
          boxShadow: FRAME_SHADOW[design.id],
        }}
      >
        <Screen design={design} beat={beat} animated={animated} />
      </div>
    </motion.div>
  );
}

export function HeroCanvas({ beat, animated }: HeroCanvasProps) {
  const { ref, scale } = useFitScale(heroDesign(beat.design).size);
  const design = heroDesign(beat.design);

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden">
      <div
        className="absolute top-1/2 left-1/2 origin-center"
        style={{
          width: design.size.w,
          height: design.size.h,
          translate: "-50% -50%",
          ...scaleStyle(scale),
        }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <Frame
            key={design.id}
            design={design}
            beat={beat}
            animated={animated}
          />
        </AnimatePresence>
      </div>
    </div>
  );
}
