import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/backport")({
  beforeLoad: () => {
    throw redirect({ to: "/chains/txc/send-to-many", replace: true });
  },
});
