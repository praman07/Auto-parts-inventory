import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../app/dashboard/sale/page";

export const Route = createFileRoute("/dashboard/sale/")({
  component: Page,
});
