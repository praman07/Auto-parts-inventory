import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../app/dashboard/gate/page";

export const Route = createFileRoute("/dashboard/gate/")({
  component: Page,
});
