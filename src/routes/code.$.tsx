import { createFileRoute, redirect } from "@tanstack/react-router";

// Old /code/* links keep working: /code/isk -> /chains/isk, everything else -> /chains/txc/*.
export const Route = createFileRoute("/code/$")({
  beforeLoad: ({ params }) => {
    const rest = (params._splat ?? "").replace(/^\/+|\/+$/g, "");
    if (rest === "isk") throw redirect({ href: "/chains/isk", statusCode: 301 });
    throw redirect({ href: rest ? `/chains/txc/${rest}` : "/chains/txc", statusCode: 301 });
  },
});
