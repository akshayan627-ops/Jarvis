import { NextRequest, NextResponse } from "next/server";
import { Groq } from "groq-sdk";
import { getEnvVar } from "@/lib/server/settings";

export async function POST(req: NextRequest) {
  const groqKey = getEnvVar("GROQ_API_KEY");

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

    // Convert File to Blob for Groq SDK
    const bytes = await audioFile.arrayBuffer();
    const fileObj = new File([bytes], audioFile.name || "audio.webm", {
      type: audioFile.type || "audio/webm",
    });

    const transcription = await client.audio.transcriptions.create({
      file: fileObj,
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
