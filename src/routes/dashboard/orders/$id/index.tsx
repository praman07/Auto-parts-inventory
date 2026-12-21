import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../../app/dashboard/orders/[id]/page";

export const Route = createFileRoute("/dashboard/orders/$id/")({
  component: Page,
});
