import * as React from "react";
import { Outlet, createFileRoute } from "@tanstack/react-router";
import Layout from "../../app/(shop)/layout";

export const Route = createFileRoute("/(shop)")({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
});
