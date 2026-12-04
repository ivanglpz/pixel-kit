import { Seo } from "@/components/seo";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { buildHomeHref } from "@/config/routes";
import type { ConsentOrganization, McpScope } from "@/domain/mcp-oauth";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useSubmitConsent } from "../hooks/useConnectionMutations";

export interface ConsentViewProps {
  readonly clientName: string;
  readonly redirectHost: string;
  readonly organizations: readonly ConsentOrganization[];
  readonly requestedScopes: readonly McpScope[];
  readonly params: Readonly<Record<string, string>>;
}

const SCOPE_KEY = {
  "mcp:read": "read",
  "mcp:edit": "edit",
  "mcp:delete": "delete",
} as const satisfies Record<McpScope, string>;

const FIELDSET_CLASS = "flex min-w-0 flex-col gap-2 border-0 p-0";
const LEGEND_CLASS = "mb-1 text-xs font-medium";
const OPTION_CLASS =
  "flex cursor-pointer items-start gap-3 rounded-md border border-edge p-3 text-xs has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50";

function ConsentShell({ children }: { readonly children: ReactNode }) {
  const t = useTranslations("oauth.consent");
  return (
    <>
      <Seo
        title={t("seoTitle")}
        description={t("seoTitle")}
        path="/oauth/authorize"
        image={null}
        type="website"
        noindex
        keywords={null}
        modifiedTime={null}
        structuredData={null}
      />
      <main className="flex min-h-dvh w-full items-center justify-center bg-background p-6 text-foreground">
        <Card className="w-full max-w-md gap-5 border-edge bg-panel p-6 shadow-none">
          {children}
        </Card>
      </main>
    </>
  );
}

export function ConsentInvalid() {
  const t = useTranslations("oauth.consent.invalid");
  return (
    <ConsentShell>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-lg font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("description")}</p>
      </div>
    </ConsentShell>
  );
}

interface OrganizationPickerProps {
  readonly organizations: readonly ConsentOrganization[];
  readonly selectedId: string;
  readonly onSelect: (organizationId: string) => void;
}

function OrganizationPicker({
  organizations,
  selectedId,
  onSelect,
}: OrganizationPickerProps) {
  const t = useTranslations("oauth.consent");
  return (
    <fieldset className={FIELDSET_CLASS}>
      <legend className={LEGEND_CLASS}>{t("organizationLegend")}</legend>
      {organizations.map((organization) => (
        <label key={organization.id} className={OPTION_CLASS}>
          <input
            type="radio"
            name="organization"
            value={organization.id}
            checked={organization.id === selectedId}
            onChange={() => onSelect(organization.id)}
            className="mt-0.5 accent-primary"
          />
          <span className="min-w-0 truncate font-medium">
            {organization.name}
          </span>
        </label>
      ))}
      <p className="text-2xs text-subtle">{t("organizationHint")}</p>
    </fieldset>
  );
}

interface ScopePickerProps {
  readonly requestedScopes: readonly McpScope[];
  readonly chosenScopes: readonly McpScope[];
  readonly onToggle: (scope: McpScope) => void;
}

function ScopePicker({
  requestedScopes,
  chosenScopes,
  onToggle,
}: ScopePickerProps) {
  const t = useTranslations("oauth.consent");
  return (
    <fieldset className={FIELDSET_CLASS}>
      <legend className={LEGEND_CLASS}>{t("scopesLegend")}</legend>
      {requestedScopes.map((scope) => {
        const key = SCOPE_KEY[scope];
        const isLocked = scope === "mcp:read";
        return (
          <label key={scope} className={OPTION_CLASS}>
            <input
              type="checkbox"
              checked={chosenScopes.includes(scope)}
              disabled={isLocked}
              onChange={() => onToggle(scope)}
              className="mt-0.5 accent-primary"
            />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="font-medium">
                {t(`scopes.${key}.label`)}
                {isLocked && (
                  <span className="ml-2 font-normal text-subtle">
                    {t("alwaysOn")}
                  </span>
                )}
              </span>
              <span className="text-subtle">
                {t(`scopes.${key}.description`)}
              </span>
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

function toggleScope(
  chosen: readonly McpScope[],
  scope: McpScope,
): readonly McpScope[] {
  return chosen.includes(scope)
    ? chosen.filter((entry) => entry !== scope)
    : [...chosen, scope];
}

function ConsentHeader({
  clientName,
  redirectHost,
}: {
  readonly clientName: string;
  readonly redirectHost: string;
}) {
  const t = useTranslations("oauth.consent");
  return (
    <div className="flex flex-col gap-1.5">
      <h1 className="text-lg font-semibold tracking-tight">
        {t("title", { client: clientName })}
      </h1>
      <p className="text-sm text-muted-foreground">
        {t("description", { client: clientName, host: redirectHost })}
      </p>
    </div>
  );
}

function ConsentWithoutOrganization(props: {
  readonly clientName: string;
  readonly redirectHost: string;
}) {
  const t = useTranslations("oauth.consent");
  return (
    <ConsentShell>
      <ConsentHeader {...props} />
      <p role="status" className="text-xs text-subtle">
        {t("noOrganizations")}
      </p>
      <div className="flex justify-end">
        <Button asChild>
          <Link href={buildHomeHref()}>{t("openApp")}</Link>
        </Button>
      </div>
    </ConsentShell>
  );
}

function ConsentActions({
  isPending,
  onAllow,
  onDeny,
}: {
  readonly isPending: boolean;
  readonly onAllow: () => void;
  readonly onDeny: () => void;
}) {
  const t = useTranslations("oauth.consent");
  return (
    <div className="flex justify-end gap-2">
      <Button
        type="button"
        variant="outline"
        disabled={isPending}
        onClick={onDeny}
      >
        {t("deny")}
      </Button>
      <Button type="button" disabled={isPending} onClick={onAllow}>
        {isPending ? t("allowing") : t("allow")}
      </Button>
    </div>
  );
}

interface ConsentFormProps extends ConsentViewProps {
  readonly firstOrganizationId: string;
}

function useConsentChoice({
  firstOrganizationId,
  requestedScopes,
  params,
}: Pick<
  ConsentFormProps,
  "firstOrganizationId" | "requestedScopes" | "params"
>) {
  const submit = useSubmitConsent();
  const [organizationId, setOrganizationId] = useState(firstOrganizationId);
  const [chosenScopes, setChosenScopes] =
    useState<readonly McpScope[]>(requestedScopes);

  const respond = (decision: "allow" | "deny") =>
    submit.mutate({ decision, params, organizationId, scopes: chosenScopes });
  const handleAllow = () => respond("allow");
  const handleDeny = () => respond("deny");
  const handleToggle = (scope: McpScope) =>
    setChosenScopes((current) => toggleScope(current, scope));

  return {
    submit,
    organizationId,
    setOrganizationId,
    chosenScopes,
    handleAllow,
    handleDeny,
    handleToggle,
  };
}

function ConsentForm(props: ConsentFormProps) {
  const t = useTranslations("oauth.consent");
  const choice = useConsentChoice(props);
  const { clientName, redirectHost, organizations, requestedScopes } = props;

  return (
    <ConsentShell>
      <ConsentHeader clientName={clientName} redirectHost={redirectHost} />
      <OrganizationPicker
        organizations={organizations}
        selectedId={choice.organizationId}
        onSelect={choice.setOrganizationId}
      />
      <ScopePicker
        requestedScopes={requestedScopes}
        chosenScopes={choice.chosenScopes}
        onToggle={choice.handleToggle}
      />
      <p className="text-2xs text-subtle">{t("revokeHint")}</p>
      {choice.submit.isError && (
        <Alert variant="destructive" className="py-2 text-xs">
          {t("error")}
        </Alert>
      )}
      <ConsentActions
        isPending={choice.submit.isPending}
        onAllow={choice.handleAllow}
        onDeny={choice.handleDeny}
      />
    </ConsentShell>
  );
}

export function ConsentView(props: ConsentViewProps) {
  const [first] = props.organizations;
  if (first === undefined) {
    return (
      <ConsentWithoutOrganization
        clientName={props.clientName}
        redirectHost={props.redirectHost}
      />
    );
  }
  return <ConsentForm {...props} firstOrganizationId={first.id} />;
}
