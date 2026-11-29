import { DotGrid } from "@/components/canvas-art/DotGrid";
import { cn } from "@/lib/utils";
import { motion, useReducedMotion } from "framer-motion";
import { Mail, Users } from "lucide-react";
import { useTranslations } from "next-intl";

interface Member {
  readonly initial: string;
  readonly name: string;
  readonly role: "owner" | "editor";
  readonly avatarClassName: string;
}

const MEMBERS: readonly Member[] = [
  { initial: "A", name: "Ana", role: "owner", avatarClassName: "bg-chart-1" },
  { initial: "L", name: "Leo", role: "editor", avatarClassName: "bg-chart-2" },
  { initial: "M", name: "Maya", role: "editor", avatarClassName: "bg-chart-4" },
];

const INVITEE = {
  initial: "J",
  name: "Jo",
  email: "jo@studio.design",
} as const;

const PROJECTS = ["projectMarketing", "projectMobile", "projectBrand"] as const;

function OrganizationCard() {
  const reduceMotion = useReducedMotion();
  const t = useTranslations("landing.teams");

  return (
    <div className="w-full max-w-xs rounded-2xl border border-border bg-card p-4 text-left shadow-sm">
      <div className="flex items-center gap-3">
        <span className="flex size-9 items-center justify-center rounded-lg bg-brand text-sm font-bold text-on-brand">
          S
        </span>
        <div>
          <p className="text-sm font-semibold text-foreground">
            {t("organization")}
          </p>
          <p className="text-xs text-muted-foreground">
            {t("organizationStats")}
          </p>
        </div>
      </div>
      <ul className="mt-4 flex flex-col gap-2">
        {MEMBERS.map((member) => (
          <li key={member.name} className="flex items-center gap-2.5">
            <span
              className={cn(
                "flex size-7 items-center justify-center rounded-full text-xs font-semibold text-white",
                member.avatarClassName,
              )}
            >
              {member.initial}
            </span>
            <span className="flex-1 text-sm text-foreground">
              {member.name}
            </span>
            <span className="rounded-md bg-muted px-1.5 py-0.5 text-2xs text-muted-foreground">
              {t(member.role)}
            </span>
          </li>
        ))}
        <motion.li
          className="flex items-center gap-2.5"
          initial={{ opacity: 1 }}
          animate={reduceMotion ? { opacity: 1 } : { opacity: [1, 1, 0, 0, 1] }}
          transition={{
            duration: 6,
            repeat: Infinity,
            times: [0, 0.55, 0.65, 0.85, 1],
          }}
        >
          <span className="flex size-7 items-center justify-center rounded-full bg-chart-3 text-xs font-semibold text-white">
            {INVITEE.initial}
          </span>
          <span className="flex-1 text-sm text-foreground">{INVITEE.name}</span>
          <span className="rounded-md bg-brand-soft px-1.5 py-0.5 text-2xs font-medium text-brand">
            {t("joined")}
          </span>
        </motion.li>
      </ul>
    </div>
  );
}

function InvitationCard() {
  const t = useTranslations("landing.teams");

  return (
    <div className="w-full max-w-64 rounded-2xl border border-border bg-card p-4 text-left shadow-sm">
      <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Mail className="size-4 text-brand" />
        {t("invitationSent")}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{INVITEE.email}</p>
      <div className="mt-3 flex gap-2">
        <span className="rounded-md bg-primary px-2 py-1 text-xs font-medium text-primary-foreground">
          {t("accept")}
        </span>
        <span className="rounded-md border border-border px-2 py-1 text-xs text-muted-foreground">
          {t("decline")}
        </span>
      </div>
    </div>
  );
}

function ProjectsCard() {
  const t = useTranslations("landing.teams");

  return (
    <div className="w-full max-w-64 rounded-2xl border border-border bg-card p-4 text-left shadow-sm">
      <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Users className="size-4 text-brand" />
        {t("sharedProjects")}
      </div>
      <ul className="mt-3 flex flex-col gap-1.5">
        {PROJECTS.map((project) => (
          <li
            key={project}
            className="rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground"
          >
            {t(project)}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function HomeTeams() {
  const t = useTranslations("landing.teams");

  return (
    <section
      id="teams"
      aria-labelledby="teams-title"
      className="scroll-mt-20 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
        <p className="text-sm font-medium text-brand">{t("eyebrow")}</p>
        <h2
          id="teams-title"
          className="mt-2 text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
        >
          {t("title")}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-lg text-pretty text-muted-foreground">
          {t("description")}
        </p>
        <div
          aria-hidden="true"
          className="relative mt-12 overflow-hidden rounded-3xl border border-border bg-muted/40 px-4 py-10 sm:px-8"
        >
          <DotGrid />
          <div className="absolute top-1/2 left-1/2 size-80 -translate-1/2 rounded-full bg-brand-soft blur-3xl" />
          <div className="relative flex flex-col items-center justify-center gap-6 md:flex-row md:items-center md:gap-0">
            <div className="max-md:hidden">
              <InvitationCard />
            </div>
            <span className="h-px w-16 border-t border-dashed border-brand max-md:hidden" />
            <OrganizationCard />
            <span className="h-px w-16 border-t border-dashed border-brand max-md:hidden" />
            <div className="max-md:hidden">
              <ProjectsCard />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
