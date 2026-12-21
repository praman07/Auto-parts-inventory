import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../app/(shop)/profile/page";

export const Route = createFileRoute("/(shop)/profile/")({
  component: Page,
});
