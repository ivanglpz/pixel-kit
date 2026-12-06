import type { GetServerSidePropsResult } from "next";
import { readConsentNext, withAuthNext } from "@/domain/auth-next";
import type { ConsentOrganization, McpScope } from "@/domain/mcp-oauth";
import { requestOrigin, type OriginHeaders } from "@/domain/oauth";
import { DEFAULT_LOCALE, toLocale } from "@/i18n/config";
import { loadAuthorizeContext } from "./mcpOAuth";
import { readSessionUserIdFromCookies } from "./middleware/auth";

export interface AuthorizeView {
  readonly clientName: string;
  readonly redirectHost: string;
  readonly organizations: readonly ConsentOrganization[];
  readonly requestedScopes: readonly McpScope[];
  readonly params: Readonly<Record<string, string>>;
}

export type AuthorizePageProps =
  | { readonly kind: "consent"; readonly view: AuthorizeView }
  | { readonly kind: "invalid" };

export interface AuthorizePageInput {
  readonly cookies: Readonly<Partial<Record<string, string>>>;
  readonly headers: OriginHeaders;
  readonly query: Readonly<
    Record<string, string | readonly string[] | undefined>
  >;
  readonly resolvedUrl: string;
  readonly locale: string | undefined;
}

function firstValues(
  query: AuthorizePageInput["query"],
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(query).flatMap(([key, value]) => {
      const first = Array.isArray(value) ? value[0] : value;
      return typeof first === "string" ? [[key, first]] : [];
    }),
  );
}

function loginRedirect(
  resolvedUrl: string,
  locale: string | undefined,
): GetServerSidePropsResult<AuthorizePageProps> {
  const resolved = toLocale(locale);
  const prefix = resolved === DEFAULT_LOCALE ? "" : `/${resolved}`;
  return {
    redirect: {
      destination: `${prefix}${withAuthNext("/login", readConsentNext(resolvedUrl))}`,
      permanent: false,
    },
  };
}

export async function resolveAuthorizePage(
  input: Readonly<AuthorizePageInput>,
): Promise<GetServerSidePropsResult<AuthorizePageProps>> {
  const origin = requestOrigin(input.headers);
  if (origin === null) return { props: { kind: "invalid" } };
  const userId = readSessionUserIdFromCookies(input.cookies);
  if (userId === null) return loginRedirect(input.resolvedUrl, input.locale);
  const params = firstValues(input.query);
  const context = await loadAuthorizeContext(userId, params, origin);
  if (context.kind === "redirect") {
    return { redirect: { destination: context.url, permanent: false } };
  }
  if (context.kind === "client-error") return { props: { kind: "invalid" } };
  const { request } = context;
  return {
    props: {
      kind: "consent",
      view: {
        clientName: request.clientName,
        redirectHost: request.redirectHost,
        organizations: request.organizations,
        requestedScopes: request.params.scopes,
        params,
      },
    },
  };
}
