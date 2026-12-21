import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../app/dashboard/orders/page";

export const Route = createFileRoute("/dashboard/orders/")({
  component: Page,
});
