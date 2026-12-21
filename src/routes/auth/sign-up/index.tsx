import { createFileRoute } from "@tanstack/react-router";
import Page from "../../../app/auth/sign-up/page";

export const Route = createFileRoute("/auth/sign-up/")({
  component: Page,
});
