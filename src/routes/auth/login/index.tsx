import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../app/auth/login/page";

export const Route = createFileRoute("/auth/login/")({
  component: Page,
});
