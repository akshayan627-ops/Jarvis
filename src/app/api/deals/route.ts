import { NextRequest, NextResponse } from "next/server";
import {
  getDeals,
  runLeadPipeline,
  sendOutreach,
  markInterested,
  bookDemo,
  closeDeal,
} from "@/lib/agents/dealPipeline";

export async function GET() {
  const deals = getDeals();
  return NextResponse.json({ deals });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, niche, location, count, dealId, date, time, billingCycle, amount } = body;

    if (action === "run_pipeline") {
      const result = await runLeadPipeline(niche || "dental", location || "Canada", count || 5);
      return NextResponse.json(result);
    }

    if (action === "send_outreach") {
      if (!dealId) return NextResponse.json({ error: "dealId required" }, { status: 400 });
      const result = sendOutreach(dealId);
      return NextResponse.json(result);
    }

    if (action === "mark_interested") {
      if (!dealId) return NextResponse.json({ error: "dealId required" }, { status: 400 });
      const deal = markInterested(dealId);
      return NextResponse.json({ deal, message: `${deal.businessName} marked interested.` });
    }

    if (action === "book_demo") {
      if (!dealId) return NextResponse.json({ error: "dealId required" }, { status: 400 });
      const result = bookDemo(dealId, date || "Tomorrow", time || "2:00 PM");
      return NextResponse.json({ ...result, message: `Demo booked for ${result.deal.businessName}.` });
    }

    if (action === "close_deal") {
      if (!dealId) return NextResponse.json({ error: "dealId required" }, { status: 400 });
      const result = closeDeal(dealId, billingCycle || "monthly", amount || 499);
      return NextResponse.json({ ...result, message: `Deal closed won for ${result.deal.businessName}!` });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to process deal request" },
      { status: 500 }
    );
  }
}
