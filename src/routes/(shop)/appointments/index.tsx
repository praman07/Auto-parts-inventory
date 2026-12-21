import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../app/(shop)/appointments/page";

export const Route = createFileRoute("/(shop)/appointments/")({
  component: Page,
});
