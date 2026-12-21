import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../app/(shop)/about/page";

export const Route = createFileRoute("/(shop)/about/")({
  component: Page,
});
