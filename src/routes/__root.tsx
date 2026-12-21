import * as React from "react";
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
} from "@tanstack/react-router";
import { Toaster } from "sonner";
import { Providers } from "@/context/providers";
import appCss from "@/app/globals.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Bhogal Auto Service" },
      { name: "description", content: "Bhogal Auto Service Workshop & Spares" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { name: "apple-mobile-web-app-title", content: "Bhogal Auto" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/manifest.json" },
    ],
  }),
  component: RootComponent,
});

function RootComponent() {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body suppressHydrationWarning className="antialiased">
        <Providers>
          <Outlet />
        </Providers>
        <Toaster
          position="top-center"
          richColors
          theme="dark"
          toastOptions={{
            className: "z-[200] !text-xs !py-2 !px-3 !rounded-xl",
            style: { fontSize: "12px" },
          }}
        />
        <Scripts />
      </body>
    </html>
  );
}
