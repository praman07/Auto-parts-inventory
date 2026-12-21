import { useMemo } from "react";
import {
  useNavigate,
  useRouterState,
  useParams as useTanStackParams,
  redirect as tanstackRedirect,
  notFound as tanstackNotFound,
} from "@tanstack/react-router";

export function usePathname(): string {
  return useRouterState({ select: (s) => s.location.pathname });
}

export function useSearchParams(): URLSearchParams {
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });
  return useMemo(() => new URLSearchParams(searchStr || ""), [searchStr]);
}

export function useParams<
  T extends Record<string, string | string[]> = Record<string, string>
>(): T {
  return useTanStackParams({ strict: false }) as unknown as T;
}

export function useRouter() {
  const navigate = useNavigate();
  return useMemo(
    () => ({
      push: (href: string, opts?: { scroll?: boolean }) => {
        void navigate({ to: href as never, resetScroll: opts?.scroll });
      },
      replace: (href: string, opts?: { scroll?: boolean }) => {
        void navigate({ to: href as never, replace: true, resetScroll: opts?.scroll });
      },
      back: () => {
        if (typeof window !== "undefined") window.history.back();
      },
      forward: () => {
        if (typeof window !== "undefined") window.history.forward();
      },
      refresh: () => {
        if (typeof window !== "undefined") window.location.reload();
      },
      prefetch: (_href: string) => {},
    }),
    [navigate]
  );
}

export function redirect(url: string): never {
  throw tanstackRedirect({ to: url as never });
}

export function notFound(): never {
  throw tanstackNotFound();
}
