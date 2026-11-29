import { PixelKitLogo } from "@/components/PixelKitLogo";
import { MotionConfig, motion } from "framer-motion";
import { useTranslations } from "next-intl";
import Link from "next/link";
import type { ReactNode } from "react";
import { AuthCanvasHero, type AuthVariant } from "./AuthCanvasHero";

interface AuthLayoutProps {
  readonly variant: AuthVariant;
  readonly title: string;
  readonly description: string;
  readonly footer: ReactNode;
  readonly children: ReactNode;
}

export function AuthLayout({
  variant,
  title,
  description,
  footer,
  children,
}: AuthLayoutProps) {
  const t = useTranslations("common");

  return (
    <MotionConfig reducedMotion="user">
      <main className="flex min-h-dvh w-full flex-col overflow-y-auto bg-background text-foreground lg:grid lg:grid-cols-[minmax(420px,520px)_1fr]">
        <div className="order-2 flex flex-1 flex-col lg:order-1">
          <header className="flex h-14 items-center px-6 lg:px-8">
            <Link
              href="/"
              aria-label={t("homeLink")}
              className="rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <PixelKitLogo />
            </Link>
          </header>
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-8"
          >
            <div className="flex flex-col gap-1.5">
              <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
              <p className="text-sm text-muted-foreground">{description}</p>
            </div>
            {children}
            <p className="text-center text-sm text-muted-foreground">
              {footer}
            </p>
          </motion.section>
        </div>
        <div className="order-1 flex lg:order-2 lg:min-h-0 [&>*]:flex-1">
          <AuthCanvasHero variant={variant} />
        </div>
      </main>
    </MotionConfig>
  );
}
