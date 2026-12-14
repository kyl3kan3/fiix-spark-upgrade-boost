import { classifySeoPath } from "./seoRouting";

export const SITE_ORIGIN = "https://maintenease.com";

function normalizePathname(pathname: string): string | null {
  if (!pathname.startsWith("/") || pathname.includes("?") || pathname.includes("#")) {
    return null;
  }

  const normalized = pathname.replace(/\/+$/, "");
  return normalized || "/";
}

export function canonicalUrlForPath(pathname: string): string | null {
  const normalizedPath = normalizePathname(pathname);
  if (!normalizedPath || classifySeoPath(normalizedPath) !== "indexable") {
    return null;
  }

  // /landing is the paid-acquisition variant of the homepage. Keep it
  // available to campaigns while consolidating its search signals to `/`.
  if (normalizedPath === "/landing") return `${SITE_ORIGIN}/`;

  return normalizedPath === "/"
    ? `${SITE_ORIGIN}/`
    : `${SITE_ORIGIN}${normalizedPath}`;
}