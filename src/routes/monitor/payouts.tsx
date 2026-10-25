import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { AssetTabs } from "@/components/monitor/AssetTabs";
import { GroupSection } from "@/components/monitor/GroupSection";
import { StatCard } from "@/components/monitor/StatCard";
import { useAssetFilter, useMonitor } from "@/components/monitor/useMonitor";
import { fmtInt } from "@/lib/monitor-types";

const title = "Daily Reward Payouts — TXC, ISK, ZCU";
const description =
  "Daily reward payout tracking across the honest.money ecosystem: totals, recipient counts, transaction counts and missed-payout detection per asset.";

export const Route = createFileRoute("/monitor/payouts")({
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
  component: PayoutsPage,
});

function PayoutsPage() {
  const [asset, setAsset] = useAssetFilter();
  const { assets, statuses, payouts } = useMonitor(asset);
  const latest = payouts[0];
  const last7 = payouts.slice(0, 7);
  const avg7 = last7.length > 0 ? last7.reduce((s, p) => s + Number(p.total_txc), 0) / last7.length : null;
  const series = [...payouts].reverse().map((p) => ({ d: p.payout_date.slice(5), txc: Number(p.total_txc) }));

  return (
    <div>
      <h1 className="font-display text-4xl leading-none sm:text-5xl">Daily Payouts</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Daily reward payouts (TXC from mineTXC, plus ISK and ZCU as their feeds come online),
        recorded day by day so a missed or short payout is obvious.
      </p>
      <div className="mt-4">
        <AssetTabs assets={assets} value={asset} onChange={setAsset} />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Last payout"
          value={latest ? `${fmtInt(latest.total_txc)} ${asset}` : "--"}
          sub={latest?.payout_date ?? "no data yet"}
          accent="primary"
        />
        <StatCard label="Recipients" value={fmtInt(latest?.recipient_count)} />
        <StatCard label="Transactions" value={fmtInt(latest?.tx_count)} />
        <StatCard label="7-day average" value={avg7 ? `${fmtInt(avg7)} ${asset}` : "--"} />
      </div>

      <div className="panel mt-6 p-4">
        <div className="label-xs">daily payout history</div>
        {series.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            No payout history recorded yet. Once the mineTXC payout feed is wired in, every day lands
            here automatically.
          </p>
        ) : (
          <div className="mt-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series}>
                <CartesianGrid stroke="var(--grid)" vertical={false} />
                <XAxis dataKey="d" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} width={60} />
                <Tooltip
                  contentStyle={{
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="txc" fill="var(--chart-1)" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {payouts.length > 0 ? (
        <div className="panel mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                {["date", "total txc", "recipients", "txs", "status"].map((h) => (
                  <th key={h} className="label-xs px-4 py-2">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {payouts.map((p) => (
                <tr key={p.payout_date} className="border-b border-border/60 last:border-0">
                  <td className="num px-4 py-2">{p.payout_date}</td>
                  <td className="num px-4 py-2">{fmtInt(p.total_txc)}</td>
                  <td className="num px-4 py-2">{fmtInt(p.recipient_count)}</td>
                  <td className="num px-4 py-2">{fmtInt(p.tx_count)}</td>
                  <td className={`num px-4 py-2 ${p.status === "paid" ? "text-up" : "text-warn"}`}>
                    {p.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <GroupSection
        title="Payout Service"
        statuses={statuses.filter((s) => s.target.kind === "payout_service")}
      />
    </div>
  );
}