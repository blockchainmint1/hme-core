import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/difficulty")({
  beforeLoad: () => {
    throw redirect({ to: "/chains/txc/difficulty", replace: true });
  },
});
