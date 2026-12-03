import { LoginView } from "@/features/account";
import { AuthCanvasHero } from "@/features/marketing";
import { enabledOAuthProviders, type OAuthProvider } from "@/domain/oauth";
import type { GetStaticProps } from "next";
import { readServiceEnv } from "@/config/services";

interface AuthPageProps {
  readonly oauthProviders: readonly OAuthProvider[];
}

export const getStaticProps: GetStaticProps<AuthPageProps> = async () => ({
  props: {
    oauthProviders: enabledOAuthProviders(readServiceEnv()),
  },
});

const LoginPage = ({ oauthProviders }: AuthPageProps) => (
  <LoginView oauthProviders={oauthProviders} hero={<AuthCanvasHero />} />
);
export default LoginPage;
