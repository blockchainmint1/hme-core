import type { ReactNode } from "react";

export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <main className="mx-auto max-w-3xl px-6 py-16">
        <div className="h-px w-20 ember-rule" />
        <h1 className="mt-6 text-4xl font-semibold text-foreground">{title}</h1>
        {updated ? (
          <p className="mt-3 text-mono-label text-muted-foreground">{updated}</p>
        ) : null}

        <div className="legal-prose mt-10 space-y-5 text-sm leading-7 text-muted-foreground [&_a]:text-brass [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-10 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground [&_li]:ml-5 [&_li]:list-disc [&_p.lead]:text-base [&_p.lead]:text-foreground [&_strong]:text-foreground [&_ul]:space-y-2">
          {children}
        </div>
      </main>
    </div>
  );
}
