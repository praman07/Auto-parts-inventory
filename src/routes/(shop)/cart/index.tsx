import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../app/(shop)/cart/page";

export const Route = createFileRoute("/(shop)/cart/")({
  component: Page,
});
