import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../app/dashboard/stock/page";

export const Route = createFileRoute("/dashboard/stock/")({
  component: Page,
});
