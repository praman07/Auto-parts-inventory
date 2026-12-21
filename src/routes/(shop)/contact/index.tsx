import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../app/(shop)/contact/page";

export const Route = createFileRoute("/(shop)/contact/")({
  component: Page,
});
