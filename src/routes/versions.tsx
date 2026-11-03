import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/versions")({
  beforeLoad: () => {
    throw redirect({ to: "/chains/txc", replace: true });
  },
});
