import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../app/dashboard/appointments/page";

export const Route = createFileRoute("/dashboard/appointments/")({
  component: Page,
});
