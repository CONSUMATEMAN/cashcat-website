import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const address = searchParams.get("address")?.trim();

    if (!address || !/^0x[a-fA-F0-9]{40}$/.test(address)) {
      return NextResponse.json({
        valid: false,
        message: "Invalid BSC contract address.",
      });
    }

    const response = await fetch(
      `https://api.dexscreener.com/latest/dex/tokens/${address}`,
      {
        next: { revalidate: 20 },
      }
    );

    if (!response.ok) {
      return NextResponse.json({
        valid: true,
        message: "Valid BSC address. No market pair data found.",
      });
    }

    const data = await response.json();

    const pairs = Array.isArray(data?.pairs)
      ? data.pairs.filter(
          (pair: any) =>
            pair?.chainId?.toLowerCase() === "bsc"
        )
      : [];

    if (!pairs.length) {
      return NextResponse.json({
        valid: true,
        message: "Valid BSC address. No active BSC market pair found.",
      });
    }

    const pair = pairs.sort(
      (a: any, b: any) =>
        Number(b?.liquidity?.usd || 0) -
        Number(a?.liquidity?.usd || 0)
    )[0];

    return NextResponse.json({
      valid: true,
      message: "BSC token market data found.",
      tokenName: pair?.baseToken?.name || "Unknown Token",
      symbol: pair?.baseToken?.symbol || "UNKNOWN",
      pair: pair?.pairAddress || "",
      liquidity: Number(pair?.liquidity?.usd || 0),
      marketCap: Number(
        pair?.marketCap || pair?.fdv || 0
      ),
    });
  } catch {
    return NextResponse.json(
      {
        valid: false,
        message: "Unable to check this contract right now.",
      },
      { status: 500 }
    );
  }
}