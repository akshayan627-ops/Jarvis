import { NextRequest, NextResponse } from "next/server";
import { Groq } from "groq-sdk";

export async function POST(req: NextRequest) {
  const groqKey = process.env.GROQ_API_KEY;

  if (!groqKey) {
    return NextResponse.json(
      { error: "GROQ_API_KEY required for speech recognition. Add it in Settings." },
      { status: 503 }
    );
  }

  try {
    const formData = await req.formData();
    const audioFile = formData.get("file") as File | null;

    if (!audioFile) {
      return NextResponse.json({ error: "No audio file provided" }, { status: 400 });
    }

    const client = new Groq({ apiKey: groqKey });

    // Convert File to the format Groq expects
    const bytes = await audioFile.arrayBuffer();
    const blob = new Blob([bytes], { type: audioFile.type });

    const transcription = await client.audio.transcriptions.create({
      file: blob as any,
      model: "whisper-large-v3",
      language: "en",
      response_format: "json",
      temperature: 0.0,
    });

    return NextResponse.json({
      text: transcription.text || "",
      confidence: 1,
    });
  } catch (error) {
    console.error("Whisper STT error:", error);
    return NextResponse.json(
      { error: `Speech recognition failed: ${error instanceof Error ? error.message : "Unknown error"}` },
      { status: 500 }
    );
  }
}
