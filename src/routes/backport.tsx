import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/backport")({
  beforeLoad: () => {
    throw redirect({ to: "/code/send-to-many", replace: true });
  },
});
