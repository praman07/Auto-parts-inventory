import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../app/dashboard/assistant/page";

export const Route = createFileRoute("/dashboard/assistant/")({
  component: Page,
});
