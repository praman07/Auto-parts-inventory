import React from "react";
import { Link as TanStackLink } from "@tanstack/react-router";

type AppLinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string | { pathname?: string; query?: Record<string, string | number | undefined> };
  prefetch?: boolean | "intent" | "render" | "viewport" | null;
  replace?: boolean;
  scroll?: boolean;
};

function resolveHref(href: AppLinkProps["href"]): string {
  if (typeof href === "string") return href;
  const pathname = href.pathname ?? "/";
  if (!href.query) return pathname;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(href.query)) {
    if (v !== undefined) params.set(k, String(v));
  }
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

export const AppLink = React.forwardRef<HTMLAnchorElement, AppLinkProps>(
  ({ href, prefetch = true, replace, scroll, children, ...rest }, ref) => {
    const to = resolveHref(href);
    const isExternal =
      /^https?:\/\//.test(to) || to.startsWith("mailto:") || to.startsWith("tel:");
    if (isExternal) {
      return (
        <a ref={ref} href={to} {...rest}>
          {children}
        </a>
      );
    }
    const preload =
      prefetch === false ? false : prefetch === "render" ? "render" : "intent";

    return (
      <TanStackLink
        ref={ref}
        to={to as never}
        replace={replace}
        resetScroll={scroll}
        preload={preload}
        {...(rest as Record<string, unknown>)}
      >
        {children}
      </TanStackLink>
    );
  }
);

AppLink.displayName = "AppLink";
export default AppLink;
