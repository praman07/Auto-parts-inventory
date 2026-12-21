import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../app/(shop)/shop/page";

export const Route = createFileRoute("/(shop)/shop/")({
  component: Page,
});
