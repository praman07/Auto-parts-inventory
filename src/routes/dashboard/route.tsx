import * as React from "react";
import { Outlet, createFileRoute } from "@tanstack/react-router";
import Layout from "../../app/dashboard/layout";

export const Route = createFileRoute("/dashboard")({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
});
