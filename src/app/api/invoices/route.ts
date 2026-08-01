import { NextResponse } from "next/server";
import { getInvoices } from "@/lib/agents/dealPipeline";

export async function GET() {
  const invoices = getInvoices();
  return NextResponse.json({ invoices });
}
