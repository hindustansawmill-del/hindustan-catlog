import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      customer_name,
      phone,
      delivery_location,
      gstin,
      items,
      summary_text,
      whatsapp_message,
    } = body;

    if (!customer_name || !phone || !delivery_location || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Missing required customer details or cart items." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, demo: true });
    }

    const supabase = await createClient();
    if (!supabase) {
      return NextResponse.json({ ok: true, demo: true });
    }

    const { data, error } = await supabase
      .from("enquiries")
      .insert({
        customer_name: String(customer_name).trim(),
        phone: String(phone).trim(),
        delivery_location: String(delivery_location).trim(),
        gstin: gstin ? String(gstin).trim() : "",
        items,
        summary_text: String(summary_text || ""),
        whatsapp_message: String(whatsapp_message || ""),
        status: "New",
      })
      .select("id")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, id: data?.id });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
