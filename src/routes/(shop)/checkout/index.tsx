import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../app/(shop)/checkout/page";

export const Route = createFileRoute("/(shop)/checkout/")({
  component: Page,
});
