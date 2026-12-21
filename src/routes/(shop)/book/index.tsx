import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../app/(shop)/book/page";

export const Route = createFileRoute("/(shop)/book/")({
  component: Page,
});
