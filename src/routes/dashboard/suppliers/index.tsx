import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../app/dashboard/suppliers/page";

export const Route = createFileRoute("/dashboard/suppliers/")({
  component: Page,
});
