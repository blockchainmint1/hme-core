import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/versions")({
  beforeLoad: () => {
    throw redirect({ to: "/code", replace: true });
  },
});
