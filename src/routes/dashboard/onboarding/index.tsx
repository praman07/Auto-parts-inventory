import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../app/dashboard/onboarding/page";

export const Route = createFileRoute("/dashboard/onboarding/")({
  component: Page,
});
