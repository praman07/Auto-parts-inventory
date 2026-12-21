import { createFileRoute } from "@tanstack/react-router";
import Page from "../../app/platform/page";

export const Route = createFileRoute("/platform/")({
  component: Page,
});
