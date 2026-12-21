import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../app/dashboard/login/page";

export const Route = createFileRoute("/dashboard/login/")({
  component: Page,
});
