import { createFileRoute } from "@tanstack/react-router";

import { GroupSection } from "@/components/monitor/GroupSection";
import { useMonitor } from "@/components/monitor/useMonitor";

const title = "honest.money Ecosystem Service Status";
const description =
  "Availability of the wider honest.money and TEXITcoin ecosystem services that sit alongside TXC Chain infrastructure.";

export const Route = createFileRoute("/monitor/ecosystem")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EcosystemPage,
});

function EcosystemPage() {
  const { statuses } = useMonitor();
  return (
    <div>
      <h1 className="font-display text-4xl leading-none sm:text-5xl">Ecosystem</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Everything else in the honest.money ecosystem worth watching — sites, docs, dashboards and
        services. Anything reachable over HTTP or JSON-RPC can be added as a target.
      </p>
      <GroupSection title="Ecosystem Services" statuses={statuses.filter((s) => s.target.kind === "ecosystem")} />
    </div>
  );
}