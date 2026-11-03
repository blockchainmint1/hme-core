import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/code/")({
  beforeLoad: () => {
    throw redirect({ href: "/chains/txc", statusCode: 301 });
  },
});
