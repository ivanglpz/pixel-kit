import { resolveAuthorizePage } from "@/db/oauthPage";
import type { AuthorizePageProps } from "@/db/oauthPage";
import { ConsentInvalid, ConsentView } from "@/features/account";
import type { GetServerSideProps } from "next";

export const getServerSideProps: GetServerSideProps<AuthorizePageProps> = ({
  req,
  res,
  query,
  resolvedUrl,
  locale,
}) => {
  res.setHeader("Cache-Control", "no-store");
  return resolveAuthorizePage({
    cookies: req.cookies,
    headers: req.headers,
    query,
    resolvedUrl,
    locale,
  });
};

export default function AuthorizePage(props: AuthorizePageProps) {
  return props.kind === "consent" ? (
    <ConsentView {...props.view} />
  ) : (
    <ConsentInvalid />
  );
}
