import { NextRequest, NextResponse } from "next/server";

const DEFAULT_CONTRACT = "0x2b539ea86c7b6111ca91494ef5b4aa21b8e8cf0f0";

const MAJOR_COINS = [
"bitcoin",
"ethereum",
"binancecoin",
"solana",
"ripple",
"dogecoin",
"cardano",
"tron",
"avalanche-2",
];

type AnyObject = Record<string, any>;

function isValidAddress(address: string) {
return /^0x[a-fA-F0-9]{40}$/.test(address);
}

function toNumber(value: unknown): number | null {
if (value === null || value === undefined || value === "") return null;

const number = Number(value);

return Number.isFinite(number) ? number : null;
}

function numberOrNull(value: unknown): number | null {
return toNumber(value);
}

/**

* GoPlus uses:
* "1" = confirmed true
* "0" = confirmed false
* null / undefined / "" = unknown
  */
  function securityState(value: unknown): "yes" | "no" | "unknown" {
  if (value === 1 || value === "1" || value === true) return "yes";

if (value === 0 || value === "0" || value === false) return "no";

return "unknown";
}

function securityBoolean(value: unknown): boolean | null {
const state = securityState(value);

if (state === "yes") return true;
if (state === "no") return false;

return null;
}

/**

* GoPlus taxes are returned from 0 to 1.
* Example:
* 0.02 = 2%
* 0.03 = 3%
  */
  function taxPercent(value: unknown): number | null {
  const number = toNumber(value);

if (number === null) return null;

return number * 100;
}

function cleanText(value: unknown): string | null {
if (value === null || value === undefined) return null;

const text = String(value).trim();

return text === "" ? null : text;
}

function riskPointsForBoolean(
value: unknown,
points: number
): number {
return securityState(value) === "yes" ? points : 0;
}

function calculateRisk(data: AnyObject) {
let score = 0;

score += riskPointsForBoolean(data.is_honeypot, 60);
score += riskPointsForBoolean(data.cannot_buy, 45);
score += riskPointsForBoolean(data.cannot_sell_all, 35);
score += riskPointsForBoolean(data.hidden_owner, 25);
score += riskPointsForBoolean(data.is_mintable, 20);
score += riskPointsForBoolean(data.is_blacklisted, 18);
score += riskPointsForBoolean(data.transfer_pausable, 15);
score += riskPointsForBoolean(data.owner_change_balance, 20);
score += riskPointsForBoolean(data.is_proxy, 10);
score += riskPointsForBoolean(data.slippage_modifiable, 10);
score += riskPointsForBoolean(data.personal_slippage_modifiable, 10);
score += riskPointsForBoolean(data.take_back_ownership, 15);
score += riskPointsForBoolean(data.selfdestruct, 15);

const buyTax = taxPercent(data.buy_tax);
const sellTax = taxPercent(data.sell_tax);

if (buyTax !== null) {
if (buyTax >= 20) score += 20;
else if (buyTax >= 10) score += 12;
else if (buyTax >= 5) score += 6;
}

if (sellTax !== null) {
if (sellTax >= 20) score += 20;
else if (sellTax >= 10) score += 12;
else if (sellTax >= 5) score += 6;
}

score = Math.min(100, score);

let riskLevel = "UNKNOWN";

if (securityState(data.is_honeypot) === "yes") {
riskLevel = "HIGH RISK";
} else if (score >= 50) {
riskLevel = "HIGH RISK";
} else if (score >= 20) {
riskLevel = "CAUTION";
} else if (score === 0) {
riskLevel = "LOW RISK";
}

return {
score,
riskLevel,
};
}

async function getDexScreener(contract: string) {
try {
const response = await fetch(
`https://api.dexscreener.com/latest/dex/tokens/${contract}`,
{
headers: {
Accept: "application/json",
},
cache: "no-store",
}
);
if (!response.ok) {
  return null;
}

const data = await response.json();

const pairs = Array.isArray(data?.pairs) ? data.pairs : [];

if (!pairs.length) {
  return null;
}

const bscPairs = pairs.filter(
  (pair: AnyObject) =>
    String(pair?.chainId || "").toLowerCase() === "bsc"
);

const candidates = bscPairs.length ? bscPairs : pairs;

const sorted = [...candidates].sort((a, b) => {
  const liquidityA =
    toNumber(a?.liquidity?.usd) ?? 0;

  const liquidityB =
    toNumber(b?.liquidity?.usd) ?? 0;

  return liquidityB - liquidityA;
});

const best = sorted[0];

return {
  priceUsd: numberOrNull(best?.priceUsd),

  marketCap:
    numberOrNull(best?.marketCap) ??
    numberOrNull(best?.fdv),

  liquidityUsd:
    numberOrNull(best?.liquidity?.usd),

  priceChange24h:
    numberOrNull(best?.priceChange?.h24),

  volume24h:
    numberOrNull(best?.volume?.h24),

  pairAddress:
    cleanText(best?.pairAddress),

  pairUrl:
    cleanText(best?.url),

  tokenName:
    cleanText(best?.baseToken?.name),

  tokenSymbol:
    cleanText(best?.baseToken?.symbol),

  dexId:
    cleanText(best?.dexId),
};
} catch {
return null;
}
}

async function getMajorCoins() {
try {
const ids = MAJOR_COINS.join(",");
const response = await fetch(
  `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`,
  {
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  }
);

if (!response.ok) {
  return [];
}

const data = await response.json();

const names: Record<string, string> = {
  bitcoin: "Bitcoin",
  ethereum: "Ethereum",
  binancecoin: "BNB",
  solana: "Solana",
  ripple: "XRP",
  dogecoin: "Dogecoin",
  cardano: "Cardano",
  tron: "TRON",
  "avalanche-2": "Avalanche",
};

return MAJOR_COINS.map((id) => {
  const coin = data?.[id];

  return {
    id,
    name: names[id] || id,
    price: numberOrNull(coin?.usd),
    change24h: numberOrNull(
      coin?.usd_24h_change
    ),
  };
}).filter((coin) => coin.price !== null);
} catch {
return [];
}
}

async function getGoPlus(contract: string) {
try {
const response = await fetch(
`https://api.gopluslabs.io/api/v1/token_security/56?contract_addresses=${contract.toLowerCase()}`,
{
headers: {
Accept: "application/json",
},
cache: "no-store",
}
);
if (!response.ok) {
  return null;
}

const json = await response.json();

const result =
  json?.result?.[contract.toLowerCase()] ??
  json?.result?.[contract] ??
  null;

if (!result) {
  return null;
}

const risk = calculateRisk(result);

const holderCount =
  numberOrNull(result?.holder_count) ??
  numberOrNull(result?.holders);

const openSource = securityBoolean(
  result?.is_open_source
);

const ownershipRenounced =
  result?.owner_address === "" ||
  result?.owner_address === null
    ? true
    : result?.owner_address
      ? false
      : null;

return {
  address: contract,

  tokenName:
    cleanText(result?.token_name),

  tokenSymbol:
    cleanText(result?.token_symbol),

  riskLevel: risk.riskLevel,

  riskScore: risk.score,

  contractVerified: openSource,

  isOpenSource: openSource,

  isHoneypot: securityBoolean(
    result?.is_honeypot
  ),

  cannotBuy: securityBoolean(
    result?.cannot_buy
  ),

  cannotSell: securityBoolean(
    result?.cannot_sell_all
  ),

  hiddenOwner: securityBoolean(
    result?.hidden_owner
  ),

  mintable: securityBoolean(
    result?.is_mintable
  ),

  blacklist: securityBoolean(
    result?.is_blacklisted
  ),

  transferPausable: securityBoolean(
    result?.transfer_pausable
  ),

  proxy: securityBoolean(
    result?.is_proxy
  ),

  ownerChangeBalance: securityBoolean(
    result?.owner_change_balance
  ),

  ownershipRenounced,

  takeBackOwnership: securityBoolean(
    result?.can_take_back_ownership
  ),

  slippageModifiable: securityBoolean(
    result?.slippage_modifiable
  ),

  personalSlippageModifiable:
    securityBoolean(
      result?.personal_slippage_modifiable
    ),

  selfDestruct: securityBoolean(
    result?.selfdestruct
  ),

  antiWhale: securityBoolean(
    result?.is_anti_whale
  ),

  tradingCooldown: securityBoolean(
    result?.trading_cooldown
  ),

  buyTax: taxPercent(result?.buy_tax),

  sellTax: taxPercent(result?.sell_tax),

  transferTax: taxPercent(
    result?.transfer_tax
  ),

  holderCount,

  holdersAvailable:
    holderCount !== null,

  isInDex: securityBoolean(
    result?.is_in_dex
  ),

  ownerAddress:
    cleanText(result?.owner_address),
};
} catch {
return null;
}
}

export async function GET(request: NextRequest) {
const { searchParams } = new URL(request.url);

const contract =
searchParams.get("contract") ||
DEFAULT_CONTRACT;

const securityRequested =
searchParams.get("security") === "true";

if (!isValidAddress(contract)) {
return NextResponse.json(
{
error: "Invalid BSC contract address.",
},
{
status: 400,
}
);
}

const normalizedContract =
contract.toLowerCase();

try {
const [market, majorCoins] =
await Promise.all([
getDexScreener(normalizedContract),
getMajorCoins(),
]);
const security =
  securityRequested
    ? await getGoPlus(normalizedContract)
    : null;

return NextResponse.json(
  {
    contract: normalizedContract,

    market: market
      ? {
          ...market,
          holders:
            security?.holderCount ?? null,
        }
      : null,

    majorCoins,

    security,

    updatedAt: new Date().toISOString(),
  },
  {
    headers: {
      "Cache-Control":
        "no-store, max-age=0",
    },
  }
);
} catch (error) {
console.error(
"Market API error:",
error
);
return NextResponse.json(
  {
    error:
      "Unable to retrieve live market/security data.",
    contract: normalizedContract,
  },
  {
    status: 500,
  }
);
}
}

