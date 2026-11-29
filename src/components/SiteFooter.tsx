import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 py-12 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <div className="h-px w-24 ember-rule" />
          <p className="mt-5 font-display text-lg text-foreground">Honest Money Core</p>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            Network updates, releases and node work for TEXITcoin, Iskander and ZeroChill.
            Part of the{" "}
            <a
              href="https://honest.money"
              target="_blank"
              rel="noreferrer"
              className="text-brass underline underline-offset-4 hover:text-primary"
            >
              honest.money
            </a>{" "}
            ecosystem. Sound money needs sound code.
          </p>
        </div>

        <div>
          <p className="text-mono-label text-muted-foreground">Chains &amp; development</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li>
              <Link to="/chains/txc" className="text-muted-foreground hover:text-foreground">
                TEXITcoin (TXC)
              </Link>
            </li>
            <li><Link to="/chains/isk" className="text-muted-foreground hover:text-foreground">Iskander (ISK)</Link></li>
            <li><Link to="/chains/zcu" className="text-muted-foreground hover:text-foreground">ZeroChill (ZCU)</Link></li>
            <li><Link to="/chains/integration" className="text-muted-foreground hover:text-foreground">App integration guide</Link></li>
            <li>
              <Link to="/chains/txc/send-to-many" className="text-muted-foreground hover:text-foreground">
                Send To Many
              </Link>
            </li>
            <li>
              <Link to="/chains/txc/difficulty" className="text-muted-foreground hover:text-foreground">
                Smoother difficulty
              </Link>
            </li>
            <li>
              <Link to="/chains/txc/checkpoint-security" className="text-muted-foreground hover:text-foreground">
                Checkpoint security
              </Link>
            </li>
            <li>
              <a
                href="https://texitcoin.org/build"
                target="_blank"
                rel="noreferrer"
                className="text-muted-foreground hover:text-foreground"
              >
                texitcoin.org/build
              </a>
            </li>
            <li>
              <a
                href="https://github.com/blockchainmint1/texitcoin"
                target="_blank"
                rel="noreferrer"
                className="text-muted-foreground hover:text-foreground"
              >
                Core repository
              </a>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-mono-label text-muted-foreground">Legal</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li>
              <Link to="/manifesto" className="text-muted-foreground hover:text-foreground">
                Manifesto
              </Link>
            </li>
            <li>
              <Link to="/terms" className="text-muted-foreground hover:text-foreground">
                Terms
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="text-muted-foreground hover:text-foreground">
                Privacy
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <p className="mx-auto max-w-6xl px-6 py-5 text-mono-label text-muted-foreground">
          Honest Money Ecosystem · TXC · ISK · ZCU
        </p>
      </div>
    </footer>
  );
}
