import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../../app/dashboard/orders/requests/page";

export const Route = createFileRoute("/dashboard/orders/requests/")({
  component: Page,
});
