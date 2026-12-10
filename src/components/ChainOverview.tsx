import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { CHAIN_CONTENT, type ChainCode } from '@/lib/chain-content';
import { ChainNodeReports } from '@/components/isk-node-reports';

export function ChainSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="border-t border-border py-10"><h2 className="font-display text-3xl text-foreground">{title}</h2><div className="mt-5 space-y-4 text-sm leading-7 text-muted-foreground">{children}</div></section>;
}

export function ChainOverview({ chain }: { chain: ChainCode }) {
  const content = CHAIN_CONTENT[chain];
  return <>
    <header className="pb-10">
      <p className="text-mono-label text-primary">Honest Money Ecosystem · {chain}</p>
      <h1 className="mt-4 font-display text-4xl leading-tight text-foreground sm:text-5xl">{content.name} <span className="text-muted-foreground">({chain})</span></h1>
      <p className="mt-5 max-w-3xl text-base leading-8 text-muted-foreground">{content.summary}</p>
      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm"><a href={content.source} className="text-brass underline underline-offset-4">Source repository ↗</a><Link to="/chains/integration" className="text-brass underline underline-offset-4">App integration guide</Link><span className="text-muted-foreground">Status reviewed · {content.reviewed}</span></div>
    </header>
    <section aria-label="Release status" className="grid border-y border-border md:grid-cols-2">
      <div className="py-7 md:border-r md:border-border md:pr-8"><p className="text-mono-label text-success">Current network</p><h2 className="mt-3 font-display text-2xl">{content.version}</h2><p className="mt-3 text-sm leading-7 text-muted-foreground">{content.status}</p></div>
      <div className="border-t border-border py-7 md:border-t-0 md:pl-8"><p className="text-mono-label text-warning">Next work · not live</p><h2 className="mt-3 font-display text-2xl">{content.next}</h2><p className="mt-3 text-sm leading-7 text-muted-foreground">{content.nextDetail}</p></div>
    </section>
    <div className="mt-10"><ChainSection title="Network facts"><dl className="divide-y divide-border">{content.facts.map(([label, value]) => <div key={label} className="grid gap-2 py-3 sm:grid-cols-[14rem_1fr]"><dt className="text-mono-label text-brass">{label}</dt><dd className="min-w-0 break-words text-foreground [overflow-wrap:anywhere]">{value}</dd></div>)}</dl></ChainSection></div>
    <ChainSection title="Nodes · latest reports"><ChainNodeReports asset={chain} /></ChainSection>
  </>;
}
