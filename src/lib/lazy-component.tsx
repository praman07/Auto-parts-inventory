import React, { Suspense, lazy, type ComponentType } from "react";

type DynamicOptions = {
  ssr?: boolean;
  loading?: ComponentType;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function lazyComponent<T extends ComponentType<any>>(
  loader: () => Promise<T | { default: T }>,
  options?: DynamicOptions
): T {
  const LazyComp = lazy(async () => {
    const mod = await loader();
    if (typeof mod === "function") return { default: mod };
    return mod;
  });

  const Fallback = options?.loading;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const Wrapper = (props: any) => {
    if (options?.ssr === false && typeof window === "undefined") {
      return Fallback ? <Fallback /> : null;
    }
    return (
      <Suspense fallback={Fallback ? <Fallback /> : null}>
        <LazyComp {...props} />
      </Suspense>
    );
  };
  return Wrapper as T;
}
