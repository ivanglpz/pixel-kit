import { DEFAULT_LOCALE, toLocale } from "@/i18n/config";
import {
  AUTH_NEXT_PARAM,
  readAuthNext,
  withAuthNext,
} from "@/domain/auth-next";
import type { GetServerSideProps } from "next";

const MOVED_PERMANENTLY = 301;

export const getServerSideProps: GetServerSideProps = async ({
  locale,
  query,
}) => {
  const resolvedLocale = toLocale(locale);
  const prefix = resolvedLocale === DEFAULT_LOCALE ? "" : `/${resolvedLocale}`;
  const next = readAuthNext(query[AUTH_NEXT_PARAM]);
  return {
    redirect: {
      destination: `${prefix}${withAuthNext("/login", next)}`,
      statusCode: MOVED_PERMANENTLY,
    },
  };
};

export default function SignupPage() {
  return null;
}
