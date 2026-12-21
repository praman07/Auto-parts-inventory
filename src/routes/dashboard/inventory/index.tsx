import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../app/dashboard/inventory/page";

export const Route = createFileRoute("/dashboard/inventory/")({
  component: Page,
});
