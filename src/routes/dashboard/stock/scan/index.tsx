import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../../app/dashboard/stock/scan/page";

export const Route = createFileRoute("/dashboard/stock/scan/")({
  component: Page,
});
