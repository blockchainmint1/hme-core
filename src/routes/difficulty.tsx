import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/difficulty")({
  beforeLoad: () => {
    throw redirect({ to: "/code/difficulty", replace: true });
  },
});
