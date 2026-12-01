"use client";

import {
ArrowRight,
BarChart3,
Check,
CircleDollarSign,
Copy,
ExternalLink,
FileSearch,
Gauge,
LineChart,
Menu,
MessageCircle,
RefreshCw,
ShieldCheck,
Sparkles,
Users,
Wallet,
X,
Zap,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const CONTRACT = "0x89c901b44738a24be4448b126c8e6f73cf8da120";

const LINKS = {
telegram: "https://t.me/cashcatgroup",
pancake:
"https://pancakeswap.finance/swap?outputCurrency=0x89c901b44738a24be4448b126c8e6f73cf8da120",
chart:
"https://poocoin.app/tokens/0x89c901b44738a24be4448b126c8e6f73cf8da120",
maestro: "https://t.me/MaestroSniperBot",
};

type MarketData = {
priceUsd: number | null;
marketCap: number | null;
liquidityUsd: number | null;
holders: number | null;
priceChange24h: number | null;
volume24h: number | null;
pairAddress: string | null;
pairUrl: string | null;
tokenName: string | null;
tokenSymbol: string | null;
};

type MajorCoin = {
id: string;
symbol: string;
price: number | null;
change24h: number | null;
};

type SecurityData = {
address: string;
tokenName: string | null;
tokenSymbol: string | null;
riskLevel: "SAFE" | "CAUTION" | "HIGH RISK" | "UNKNOWN";
riskScore: number | null;
isOpenSource: boolean | null;
isHoneypot: boolean | null;
cannotBuy: boolean | null;
cannotSell: boolean | null;
buyTax: number | null;
sellTax: number | null;
hiddenOwner: boolean | null;
mintable: boolean | null;
blacklist: boolean | null;
transferPausable: boolean | null;
ownerChangeBalance: boolean | null;
isProxy: boolean | null;
ownershipRenounced: boolean | null;
holderCount: number | null;
};

type ApiResponse = {
market?: MarketData;
majors?: MajorCoin[];
security?: SecurityData;
error?: string;
};

function formatUsd(value: number | null, compact = false) {
if (value === null || Number.isNaN(value)) return "—";

if (compact) {
return new Intl.NumberFormat("en-US", {
style: "currency",
currency: "USD",
notation: "compact",
maximumFractionDigits: 2,
}).format(value);
}

if (value < 0.01) {
return `$${value.toFixed(8)}`;
}

if (value < 1) {
return `$${value.toFixed(6)}`;
}

return new Intl.NumberFormat("en-US", {
style: "currency",
currency: "USD",
maximumFractionDigits: 4,
}).format(value);
}

function formatNumber(value: number | null) {
if (value === null || Number.isNaN(value)) return "—";

return new Intl.NumberFormat("en-US", {
notation: "compact",
maximumFractionDigits: 2,
}).format(value);
}

function formatPercent(value: number | null) {
if (value === null || Number.isNaN(value)) return "—";

return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

function shortenAddress(address: string) {
return `${address.slice(0, 8)}...${address.slice(-6)}`;
}

function MarketCard({
icon,
label,
value,
sub,
}: {
icon: React.ReactNode;
label: string;
value: string;
sub?: string;
}) {
return ( <div className="group rounded-2xl border border-white/10 bg-white/[0.045] p-5 backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-amber-400/40 hover:bg-white/[0.07]"> <div className="mb-4 flex items-center justify-between"> <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/20 bg-amber-400/10 text-amber-300">
{icon} </div> <div className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_14px_rgba(52,211,153,.9)]" /> </div>

  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/45">
    {label}
  </p>

  <p className="mt-2 text-2xl font-black tracking-tight text-white">
    {value}
  </p>

  {sub && <p className="mt-1 text-xs text-white/40">{sub}</p>}
</div>

);
}

function SecurityRow({
label,
value,
positiveWhen = true,
}: {
label: string;
value: boolean | null;
positiveWhen?: boolean;
}) {
const good =
value === null ? null : positiveWhen ? value === true : value === false;

return ( <div className="flex items-center justify-between border-b border-white/8 py-3 last:border-0"> <span className="text-sm text-white/65">{label}</span>

  <div className="flex items-center gap-2">
    <span
      className={`text-sm font-bold ${
        good === null
          ? "text-white/45"
          : good
            ? "text-emerald-400"
            : "text-red-400"
      }`}
    >
      {value === null ? "Unknown" : value ? "Yes" : "No"}
    </span>

    {good === true && (
      <Check className="h-4 w-4 text-emerald-400" />
    )}

    {good === false && <X className="h-4 w-4 text-red-400" />}
  </div>
</div>

);
}

export default function Home() {
const [mobileOpen, setMobileOpen] = useState(false);
const [market, setMarket] = useState<MarketData | null>(null);
const [majors, setMajors] = useState<MajorCoin[]>([]);
const [security, setSecurity] = useState<SecurityData | null>(null);
const [loadingMarket, setLoadingMarket] = useState(true);
const [loadingSecurity, setLoadingSecurity] = useState(false);
const [checkerAddress, setCheckerAddress] = useState(CONTRACT);
const [copied, setCopied] = useState(false);
const [checkerError, setCheckerError] = useState("");

const tickerCoins = useMemo(() => {
const valid = majors.filter((coin) => coin.price !== null);
return [...valid, ...valid];
}, [majors]);

async function loadMarket() {
try {
setLoadingMarket(true);

  const response = await fetch(
    `/api/market?contract=${encodeURIComponent(CONTRACT)}`,
    { cache: "no-store" },
  );

  const data: ApiResponse = await response.json();

  if (data.market) {
    setMarket(data.market);
  }

  if (data.majors) {
    setMajors(data.majors);
  }
} catch {
  // Keep the existing UI values if the API temporarily fails.
} finally {
  setLoadingMarket(false);
}

}

async function runSecurityCheck(address = checkerAddress) {
setCheckerError("");
setLoadingSecurity(true);

try {
  const response = await fetch(
    `/api/market?contract=${encodeURIComponent(address)}&security=true`,
    { cache: "no-store" },
  );

  const data: ApiResponse = await response.json();

  if (!response.ok || !data.security) {
    throw new Error(data.error || "Unable to check this contract.");
  }

  setSecurity(data.security);
} catch (error) {
  setSecurity(null);
  setCheckerError(
    error instanceof Error
      ? error.message
      : "Unable to check this contract.",
  );
} finally {
  setLoadingSecurity(false);
}

}

async function copyContract() {
try {
await navigator.clipboard.writeText(CONTRACT);
setCopied(true);

  window.setTimeout(() => {
    setCopied(false);
  }, 1800);
} catch {
  setCopied(false);
}

}

useEffect(() => {
loadMarket();

const interval = window.setInterval(() => {
  loadMarket();
}, 30000);

return () => window.clearInterval(interval);

}, []);

useEffect(() => {
runSecurityCheck(CONTRACT);
}, []);

const riskClass =
security?.riskLevel === "SAFE"
? "text-emerald-400"
: security?.riskLevel === "CAUTION"
? "text-amber-300"
: security?.riskLevel === "HIGH RISK"
? "text-red-400"
: "text-white/50";

return ( <main className="min-h-screen overflow-x-hidden bg-[#050505] text-white"> <style jsx global>{`
html {
scroll-behavior: smooth;
}

    body {
      background: #050505;
    }

    @keyframes cashcat-marquee {
      from {
        transform: translateX(0);
      }

      to {
        transform: translateX(-50%);
      }
    }

    .cashcat-marquee {
      animation: cashcat-marquee 34s linear infinite;
      width: max-content;
    }

    .cashcat-marquee:hover {
      animation-play-state: paused;
    }
  `}</style>

  <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
    <div className="absolute left-1/2 top-[-300px] h-[700px] w-[700px] -translate-x-1/2 rounded-full bg-amber-500/10 blur-[150px]" />
    <div className="absolute right-[-200px] top-[30%] h-[500px] w-[500px] rounded-full bg-orange-500/[0.07] blur-[130px]" />
    <div className="absolute bottom-[-200px] left-[-200px] h-[500px] w-[500px] rounded-full bg-emerald-500/[0.045] blur-[140px]" />
  </div>

  <div className="fixed left-0 right-0 top-0 z-50 overflow-hidden border-b border-white/10 bg-black/80 backdrop-blur-xl">
    <div className="cashcat-marquee flex min-h-9 items-center gap-8 whitespace-nowrap px-4 text-[11px] font-bold uppercase tracking-[0.16em]">
      {tickerCoins.length > 0 ? (
        tickerCoins.map((coin, index) => (
          <div
            key={`${coin.id}-${index}`}
            className="flex items-center gap-2 text-white/70"
          >
            <span className="text-amber-300">{coin.symbol}</span>
            <span>{formatUsd(coin.price)}</span>
            <span
              className={
                coin.change24h !== null && coin.change24h >= 0
                  ? "text-emerald-400"
                  : "text-red-400"
              }
            >
              {formatPercent(coin.change24h)}
            </span>
          </div>
        ))
      ) : (
        <>
          {["BTC", "ETH", "BNB", "SOL", "XRP", "DOGE"].map((symbol) => (
            <div key={symbol} className="text-white/50">
              {symbol} <span className="text-amber-300">Loading...</span>
            </div>
          ))}
        </>
      )}
    </div>
  </div>

  <nav className="fixed left-0 right-0 top-9 z-40 border-b border-white/8 bg-black/60 backdrop-blur-2xl">
    <div className="mx-auto flex h-[74px] max-w-7xl items-center justify-between px-5 sm:px-8">
      <a href="#home" className="flex items-center gap-3">
        <img
          src="/cashcat-logo.png"
          alt="Cashcat"
          className="h-11 w-11 rounded-xl object-contain"
        />

        <div>
          <div className="text-lg font-black tracking-tight">CASHCAT</div>
          <div className="text-[9px] font-bold uppercase tracking-[0.28em] text-amber-300">
            $CATS
          </div>
        </div>
      </a>

      <div className="hidden items-center gap-7 text-sm font-semibold text-white/65 md:flex">
        <a href="#about" className="transition hover:text-white">
          About
        </a>

        <a href="#market" className="transition hover:text-white">
          Market
        </a>

        <a href="#security" className="transition hover:text-white">
          Security
        </a>

        <a href="#community" className="transition hover:text-white">
          Community
        </a>

        <a
          href={LINKS.pancake}
          target="_blank"
          rel="noreferrer"
          className="rounded-full border border-amber-400/30 bg-amber-400/10 px-5 py-2.5 text-amber-300 transition hover:border-amber-300 hover:bg-amber-400/15"
        >
          Buy $CATS
        </a>
      </div>

      <button
        type="button"
        onClick={() => setMobileOpen((value) => !value)}
        className="rounded-xl border border-white/10 p-2.5 text-white md:hidden"
        aria-label="Toggle menu"
      >
        {mobileOpen ? (
          <X className="h-5 w-5" />
        ) : (
          <Menu className="h-5 w-5" />
        )}
      </button>
    </div>

    {mobileOpen && (
      <div className="border-t border-white/8 bg-black/95 px-5 py-5 md:hidden">
        <div className="flex flex-col gap-4 text-sm font-semibold text-white/75">
          <a
            href="#about"
            onClick={() => setMobileOpen(false)}
            className="py-2"
          >
            About
          </a>

          <a
            href="#market"
            onClick={() => setMobileOpen(false)}
            className="py-2"
          >
            Market
          </a>

          <a
            href="#security"
            onClick={() => setMobileOpen(false)}
            className="py-2"
          >
            Security
          </a>

          <a
            href="#community"
            onClick={() => setMobileOpen(false)}
            className="py-2"
          >
            Community
          </a>

          <a
            href={LINKS.pancake}
            target="_blank"
            rel="noreferrer"
            className="mt-1 rounded-xl bg-amber-400 px-5 py-3 text-center font-black text-black"
          >
            Buy $CATS
          </a>
        </div>
      </div>
    )}
  </nav>

  <section
    id="home"
    className="relative flex min-h-screen items-center justify-center px-5 pb-20 pt-44 sm:px-8"
  >
    <div className="mx-auto grid w-full max-w-7xl items-center gap-12 lg:grid-cols-[1.05fr_.95fr]">
      <div className="text-center lg:text-left">
        <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/8 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-amber-300">
          <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,.8)]" />
          Live & Tradable Now
        </div>

        <h1 className="text-6xl font-black leading-[0.9] tracking-[-0.055em] sm:text-8xl lg:text-[7.4rem]">
          THE MEME.
          <br />
          <span className="bg-gradient-to-r from-amber-200 via-yellow-400 to-orange-400 bg-clip-text text-transparent">
            THE MONEY.
          </span>
          <br />
          THE MOVEMENT.
        </h1>

        <p className="mx-auto mt-8 max-w-2xl text-base leading-7 text-white/55 sm:text-lg lg:mx-0">
          CASHCAT is a community-powered crypto movement built around one
          simple idea: every holder is part of the team. Built to be loud,
          fast, memorable and ready for the next run.
        </p>

        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
          <a
            href={LINKS.pancake}
            target="_blank"
            rel="noreferrer"
            className="group inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-7 py-4 text-sm font-black text-black shadow-[0_0_35px_rgba(251,191,36,.18)] transition hover:-translate-y-0.5 hover:bg-yellow-300"
          >
            Buy $CATS on PancakeSwap
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </a>

          <a
            href={LINKS.telegram}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-7 py-4 text-sm font-black text-white transition hover:border-amber-400/30 hover:bg-white/[0.07]"
          >
            <MessageCircle className="h-4 w-4" />
            Join Community
          </a>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-xs font-semibold text-white/40 lg:justify-start">
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4 text-emerald-400" />
            100 Trillion Supply
          </span>

          <span className="flex items-center gap-2">
            <Check className="h-4 w-4 text-emerald-400" />
            5% Tax
          </span>

          <span className="flex items-center gap-2">
            <Check className="h-4 w-4 text-emerald-400" />
            3% Max Wallet
          </span>
        </div>
      </div>

      <div className="flex justify-center lg:justify-end">
        <div className="relative">
          <div className="absolute inset-0 scale-75 rounded-full bg-amber-400/15 blur-[100px]" />

          <div className="relative flex min-h-[360px] w-[360px] items-center justify-center sm:min-h-[460px] sm:w-[460px] lg:min-h-[540px] lg:w-[540px]">
            <div className="absolute inset-[8%] rounded-full border border-amber-300/15" />
            <div className="absolute inset-[15%] rounded-full border border-white/8" />

            <img
              src="/cashcat-logo.png"
              alt="CASHCAT $CATS"
              className="relative z-10 w-[330px] object-contain drop-shadow-[0_25px_70px_rgba(251,191,36,.28)] sm:w-[420px] lg:w-[510px]"
            />
          </div>

          <div className="absolute -bottom-2 left-1/2 z-20 -translate-x-1/2 rounded-full border border-amber-400/20 bg-black/80 px-5 py-2 text-xs font-black uppercase tracking-[0.2em] text-amber-300 backdrop-blur-xl">
            CASHCAT $CATS
          </div>
        </div>
      </div>
    </div>
  </section>

  <section className="border-y border-white/8 bg-white/[0.025]">
    <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-white/8 px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-8">
      <div className="px-5 py-7 text-center sm:py-9">
        <p className="text-3xl font-black text-white">100T</p>
        <p className="mt-1 text-xs font-bold uppercase tracking-[0.2em] text-white/35">
          Total Supply
        </p>
      </div>

      <div className="px-5 py-7 text-center sm:py-9">
        <p className="text-3xl font-black text-amber-300">5%</p>
        <p className="mt-1 text-xs font-bold uppercase tracking-[0.2em] text-white/35">
          Tax
        </p>
      </div>

      <div className="px-5 py-7 text-center sm:py-9">
        <p className="text-3xl font-black text-white">3%</p>
        <p className="mt-1 text-xs font-bold uppercase tracking-[0.2em] text-white/35">
          Max Wallet
        </p>
      </div>
    </div>
  </section>

  <section
    id="about"
    className="mx-auto max-w-7xl scroll-mt-32 px-5 py-24 sm:px-8 lg:py-32"
  >
    <div className="grid gap-12 lg:grid-cols-[.85fr_1.15fr]">
      <div>
        <div className="mb-5 flex items-center gap-2 text-xs font-black uppercase tracking-[0.25em] text-amber-300">
          <Sparkles className="h-4 w-4" />
          The Cashcat Thesis
        </div>

        <h2 className="max-w-xl text-4xl font-black tracking-tight sm:text-6xl">
          $CATS isn&apos;t waiting for the market.
          <span className="text-amber-300"> $CATS IS THE MARKET.</span>
        </h2>
      </div>

      <div className="space-y-6 text-base leading-8 text-white/55 sm:text-lg">
        <p>
          CASHCAT was created around the culture that makes crypto move:
          community, memes, conviction and the hunt for the next big
          opportunity. It is designed to be instantly recognizable and
          simple enough for anyone to understand.
        </p>

        <p>
          There is no complicated story hiding behind the brand. CASHCAT
          is about building a recognizable community around a memorable
          ticker, creating attention, and giving holders a place to
          participate in the movement together.
        </p>

        <p>
          The mission is straightforward: grow the community, expand the
          visibility of $CATS, keep building the brand and turn every
          holder into another voice pushing the movement forward.
        </p>

        <div className="grid gap-4 pt-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/8 bg-white/[0.035] p-5">
            <Users className="mb-4 h-6 w-6 text-amber-300" />
            <h3 className="font-black text-white">Community Powered</h3>
            <p className="mt-2 text-sm leading-6 text-white/45">
              Every holder adds another voice, another connection and
              another reason for $CATS to keep moving.
            </p>
          </div>

          <div className="rounded-2xl border border-white/8 bg-white/[0.035] p-5">
            <Zap className="mb-4 h-6 w-6 text-amber-300" />
            <h3 className="font-black text-white">Built for Momentum</h3>
            <p className="mt-2 text-sm leading-6 text-white/45">
              A simple identity, a strong ticker and a brand designed to
              stand out when the market gets loud.
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section
    id="market"
    className="scroll-mt-32 border-y border-white/8 bg-white/[0.02] py-24 sm:py-28"
  >
    <div className="mx-auto max-w-7xl px-5 sm:px-8">
      <div className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <div className="mb-4 flex items-center gap-2 text-xs font-black uppercase tracking-[0.25em] text-emerald-400">
            <Gauge className="h-4 w-4" />
            Live Market Data
          </div>

          <h2 className="text-4xl font-black tracking-tight sm:text-6xl">
            Watch $CATS move.
          </h2>

          <p className="mt-4 max-w-2xl text-white/45">
            Market information refreshes automatically so you can keep an
            eye on price, market cap, liquidity, volume and momentum.
          </p>
        </div>

        <button
          type="button"
          onClick={loadMarket}
          disabled={loadingMarket}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-bold text-white/70 transition hover:border-amber-400/30 hover:text-white disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${loadingMarket ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MarketCard
          icon={<CircleDollarSign className="h-5 w-5" />}
          label="Price"
          value={formatUsd(market?.priceUsd ?? null)}
          sub={
            market?.priceChange24h !== null &&
            market?.priceChange24h !== undefined
              ? `${formatPercent(market.priceChange24h)} 24h`
              : "Live pair price"
          }
        />

        <MarketCard
          icon={<BarChart3 className="h-5 w-5" />}
          label="Market Cap"
          value={formatUsd(market?.marketCap ?? null, true)}
          sub="Current valuation"
        />

        <MarketCard
          icon={<Wallet className="h-5 w-5" />}
          label="Liquidity"
          value={formatUsd(market?.liquidityUsd ?? null, true)}
          sub="DEX liquidity"
        />

        <MarketCard
          icon={<Users className="h-5 w-5" />}
          label="Holders"
          value={formatNumber(market?.holders ?? null)}
          sub="On-chain holder count"
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MarketCard
          icon={<LineChart className="h-5 w-5" />}
          label="24h Volume"
          value={formatUsd(market?.volume24h ?? null, true)}
          sub="Trading volume"
        />

        <MarketCard
          icon={<Zap className="h-5 w-5" />}
          label="24h Change"
          value={formatPercent(market?.priceChange24h ?? null)}
          sub="Price movement"
        />

        <MarketCard
          icon={<Wallet className="h-5 w-5" />}
          label="Pair"
          value={
            market?.pairAddress
              ? shortenAddress(market.pairAddress)
              : "Loading..."
          }
          sub="Active DEX pair"
        />
      </div>

      <div className="mt-10 overflow-hidden rounded-3xl border border-white/10 bg-black">
        <div className="flex flex-col justify-between gap-4 border-b border-white/8 px-5 py-5 sm:flex-row sm:items-center sm:px-7">
          <div>
            <h3 className="font-black">Live $CATS Chart</h3>
            <p className="mt-1 text-xs text-white/35">
              Powered by the live DEX market pair
            </p>
          </div>

          <a
            href={market?.pairUrl || LINKS.chart}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-sm font-bold text-amber-300 hover:text-yellow-200"
          >
            Open full chart
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>

        <div className="h-[520px] w-full">
          <iframe
            title="CASHCAT live chart"
            src={`https://dexscreener.com/bsc/${market?.pairAddress || CONTRACT}?embed=1&theme=dark&info=0`}
            className="h-full w-full border-0"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  </section>

  <section className="border-b border-white/8 py-24 sm:py-28">
    <div className="mx-auto max-w-7xl px-5 sm:px-8">
      <div className="mb-10">
        <div className="mb-4 text-xs font-black uppercase tracking-[0.25em] text-amber-300">
          Major Crypto Tracker
        </div>

        <h2 className="text-3xl font-black tracking-tight sm:text-5xl">
          The market never stops.
        </h2>
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025]">
        <div className="cashcat-marquee flex min-h-[92px] items-center gap-3 px-4">
          {(majors.length > 0 ? [...majors, ...majors] : []).map(
            (coin, index) => (
              <div
                key={`${coin.id}-tracker-${index}`}
                className="flex min-w-[190px] items-center justify-between gap-5 rounded-xl border border-white/8 bg-black/40 px-4 py-3"
              >
                <div>
                  <div className="text-xs font-black uppercase text-amber-300">
                    {coin.symbol}
                  </div>
                  <div className="mt-1 text-sm font-bold text-white">
                    {formatUsd(coin.price)}
                  </div>
                </div>

                <div
                  className={`text-xs font-bold ${
                    coin.change24h !== null && coin.change24h >= 0
                      ? "text-emerald-400"
                      : "text-red-400"
                  }`}
                >
                  {formatPercent(coin.change24h)}
                </div>
              </div>
            ),
          )}
        </div>
      </div>
    </div>
  </section>

  <section
    id="security"
    className="scroll-mt-32 mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32"
  >
    <div className="grid gap-12 lg:grid-cols-[.85fr_1.15fr]">
      <div>
        <div className="mb-5 flex items-center gap-2 text-xs font-black uppercase tracking-[0.25em] text-emerald-400">
          <ShieldCheck className="h-4 w-4" />
          Contract Security
        </div>

        <h2 className="text-4xl font-black tracking-tight sm:text-6xl">
          Check before
          <span className="text-amber-300"> you ape.</span>
        </h2>

        <p className="mt-6 max-w-xl text-base leading-7 text-white/50">
          Use the contract checker to inspect important security signals
          such as honeypot risk, taxes, hidden ownership, minting,
          blacklist controls, pausing and proxy status.
        </p>

        <div className="mt-8 rounded-2xl border border-white/8 bg-white/[0.035] p-5">
          <div className="flex items-center gap-3">
            <FileSearch className="h-5 w-5 text-amber-300" />
            <div>
              <p className="font-black">Always verify the address</p>
              <p className="mt-1 text-xs leading-5 text-white/40">
                Security data is provided as an additional research tool,
                not financial advice.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-white/10 bg-white/[0.035] p-5 shadow-2xl shadow-black/30 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row">
          <input
            value={checkerAddress}
            onChange={(event) => setCheckerAddress(event.target.value)}
            placeholder="Paste a BSC contract address"
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/60 px-4 py-3 text-sm text-white outline-none placeholder:text-white/25 focus:border-amber-400/50"
          />

          <button
            type="button"
            onClick={() => runSecurityCheck()}
            disabled={loadingSecurity}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-black text-black transition hover:bg-yellow-300 disabled:opacity-50"
          >
            {loadingSecurity ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            Check Contract
          </button>
        </div>

        {checkerError && (
          <div className="mt-5 rounded-xl border border-red-500/20 bg-red-500/8 px-4 py-3 text-sm text-red-300">
            {checkerError}
          </div>
        )}

        {security && (
          <>
            <div className="mt-7 flex flex-col justify-between gap-5 rounded-2xl border border-white/8 bg-black/40 p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/35">
                  Contract
                </p>

                <p className="mt-2 break-all font-mono text-sm text-white/70">
                  {security.address}
                </p>

                {(security.tokenName || security.tokenSymbol) && (
                  <p className="mt-2 text-sm font-bold text-amber-300">
                    {security.tokenName || "Unknown Token"}{" "}
                    {security.tokenSymbol
                      ? `$${security.tokenSymbol}`
                      : ""}
                  </p>
                )}
              </div>

              <div className="shrink-0 rounded-2xl border border-white/8 bg-white/[0.035] px-5 py-4 text-center">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/35">
                  Risk Level
                </p>

                <p className={`mt-1 text-xl font-black ${riskClass}`}>
                  {security.riskLevel}
                </p>

                {security.riskScore !== null && (
                  <p className="mt-1 text-xs text-white/35">
                    Risk score: {security.riskScore}/100
                  </p>
                )}
              </div>
            </div>

            <div className="mt-7 grid gap-x-8 sm:grid-cols-2">
              <div>
                <SecurityRow
                  label="Contract Verified"
                  value={security.isOpenSource}
                />

                <SecurityRow
                  label="Honeypot"
                  value={security.isHoneypot}
                  positiveWhen={false}
                />

                <SecurityRow
                  label="Cannot Buy"
                  value={security.cannotBuy}
                  positiveWhen={false}
                />

                <SecurityRow
                  label="Cannot Sell"
                  value={security.cannotSell}
                  positiveWhen={false}
                />

                <SecurityRow
                  label="Hidden Owner"
                  value={security.hiddenOwner}
                  positiveWhen={false}
                />

                <SecurityRow
                  label="Mintable"
                  value={security.mintable}
                  positiveWhen={false}
                />
              </div>

              <div>
                <SecurityRow
                  label="Blacklist"
                  value={security.blacklist}
                  positiveWhen={false}
                />

                <SecurityRow
                  label="Transfer Pausable"
                  value={security.transferPausable}
                  positiveWhen={false}
                />

                <SecurityRow
                  label="Proxy Contract"
                  value={security.isProxy}
                  positiveWhen={false}
                />

                <SecurityRow
                  label="Owner Can Change Balance"
                  value={security.ownerChangeBalance}
                  positiveWhen={false}
                />

                <SecurityRow
                  label="Ownership Renounced"
                  value={security.ownershipRenounced}
                />

                <SecurityRow
                  label="Holder Count Available"
                  value={security.holderCount !== null}
                />
              </div>
            </div>

            <div className="mt-7 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-white/8 bg-black/30 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/35">
                  Buy Tax
                </p>
                <p className="mt-2 text-xl font-black text-white">
                  {security.buyTax === null
                    ? "—"
                    : `${security.buyTax.toFixed(2)}%`}
                </p>
              </div>

              <div className="rounded-xl border border-white/8 bg-black/30 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/35">
                  Sell Tax
                </p>
                <p className="mt-2 text-xl font-black text-white">
                  {security.sellTax === null
                    ? "—"
                    : `${security.sellTax.toFixed(2)}%`}
                </p>
              </div>

              <div className="rounded-xl border border-white/8 bg-black/30 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/35">
                  Holders
                </p>
                <p className="mt-2 text-xl font-black text-white">
                  {formatNumber(security.holderCount)}
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  </section>

  <section
    id="community"
    className="scroll-mt-32 border-y border-white/8 bg-gradient-to-br from-amber-400/[0.08] via-orange-400/[0.035] to-transparent py-24 sm:py-32"
  >
    <div className="mx-auto max-w-5xl px-5 text-center sm:px-8">
      <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/25 bg-amber-400/10">
        <Users className="h-7 w-7 text-amber-300" />
      </div>

      <p className="text-xs font-black uppercase tracking-[0.25em] text-amber-300">
        Every Holder is a Team
      </p>

      <h2 className="mt-5 text-5xl font-black tracking-[-0.04em] sm:text-7xl">
        CATCH THE CASH.
        <br />
        <span className="text-amber-300">CHASE THE RUN.</span>
      </h2>

      <p className="mx-auto mt-7 max-w-2xl text-base leading-7 text-white/50 sm:text-lg">
        The next chapter is built by the community. Join the conversation,
        share the meme, bring your people and help make $CATS impossible
        to ignore.
      </p>

      <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
        <a
          href={LINKS.telegram}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-7 py-4 text-sm font-black text-black transition hover:bg-yellow-300"
        >
          <MessageCircle className="h-4 w-4" />
          Join Telegram
        </a>

        <a
          href={LINKS.maestro}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-7 py-4 text-sm font-black text-white transition hover:border-amber-400/30"
        >
          Trade with Maestro
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>
    </div>
  </section>

  <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
    <div className="rounded-3xl border border-amber-400/15 bg-gradient-to-br from-amber-400/[0.08] via-white/[0.025] to-transparent p-7 sm:p-10">
      <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-300">
            Official Contract
          </p>

          <h2 className="mt-3 text-3xl font-black sm:text-4xl">
            Keep the real $CATS address saved.
          </h2>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="min-w-0 overflow-hidden rounded-xl border border-white/8 bg-black/50 px-4 py-3">
              <p className="truncate font-mono text-sm text-white/60">
                {CONTRACT}
              </p>
            </div>

            <button
              type="button"
              onClick={copyContract}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-5 py-3 text-sm font-black text-white transition hover:border-amber-400/30"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
          <a
            href={LINKS.pancake}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-3.5 text-sm font-black text-black transition hover:bg-yellow-300"
          >
            Buy on PancakeSwap
            <ExternalLink className="h-4 w-4" />
          </a>

          <a
            href={LINKS.chart}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-6 py-3.5 text-sm font-black text-white"
          >
            View Chart
            <LineChart className="h-4 w-4" />
          </a>
        </div>
      </div>
    </div>
  </section>

  <footer className="border-t border-white/8 px-5 py-10 sm:px-8">
    <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 text-center sm:flex-row sm:items-center sm:text-left">
      <div className="flex items-center justify-center gap-3 sm:justify-start">
        <img
          src="/cashcat-logo.png"
          alt="Cashcat"
          className="h-10 w-10 rounded-xl object-contain"
        />

        <div>
          <p className="font-black">CASHCAT $CATS</p>
          <p className="text-xs text-white/35">
            The Meme. The Money. The Movement.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-5 text-xs font-bold text-white/40 sm:justify-end">
        <a
          href={LINKS.telegram}
          target="_blank"
          rel="noreferrer"
          className="transition hover:text-amber-300"
        >
          Telegram
        </a>

        <a
          href={LINKS.pancake}
          target="_blank"
          rel="noreferrer"
          className="transition hover:text-amber-300"
        >
          PancakeSwap
        </a>

        <a
          href={LINKS.chart}
          target="_blank"
          rel="noreferrer"
          className="transition hover:text-amber-300"
        >
          Chart
        </a>

        <a
          href={LINKS.maestro}
          target="_blank"
          rel="noreferrer"
          className="transition hover:text-amber-300"
        >
          Maestro
        </a>
      </div>
    </div>

    <div className="mx-auto mt-8 max-w-7xl border-t border-white/6 pt-6 text-center text-[11px] text-white/25">
      © {new Date().getFullYear()} CASHCAT. Community powered.
    </div>
  </footer>
</main>

);
}

