import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../../app/(shop)/shop/[id]/page";

export const Route = createFileRoute("/(shop)/shop/$id/")({
  component: Page,
});
