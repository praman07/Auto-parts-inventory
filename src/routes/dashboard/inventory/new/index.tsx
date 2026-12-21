import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../../app/dashboard/inventory/new/page";

export const Route = createFileRoute("/dashboard/inventory/new/")({
  component: Page,
});
