import { getEnvVar } from "@/lib/server/settings";
import { readLocalJson, writeLocalJson } from "@/lib/local-store";
import { routeLlm, type LlmMessage } from "@/lib/llm/router";

export interface PexelsVideo {
  id: number;
  url: string;
  image: string;
  duration: number;
  user: string;
  videoFiles: { link: string; quality: string; width: number; height: number }[];
}

export interface ContentPipelineProject {
  id: string;
  title: string;
  topic: string;
  platform: string;
  status: "scripted" | "footage_matched" | "editing" | "ready" | "published";
  script: string;
  hook: string;
  bodyScript: string;
  cta: string;
  description: string;
  tags: string;
  pexelsFootage: { query: string; videoUrl: string; previewImage: string }[];
  editingInstructions: string;
  bestPublishTime: string;
  createdAt: string;
  updatedAt: string;
}

export async function generateScript(topic: string, platform: string): Promise<{
  script: string;
  title: string;
  hook: string;
  bodyScript: string;
  cta: string;
  tags: string;
  description: string;
}> {
  const platformGuides: Record<string, string> = {
    youtube: "Hook in first 3 seconds, structure in 3 sections, clear visual callouts, subscribe CTA",
    tiktok: "Fast-paced, bold hook statement, caption overlays, high energy, trending audio cue",
    instagram: "Visually aesthetic, 30-60 seconds, strong overlay hook text, save & share CTA",
    linkedin: "Professional insight, hook with industry stat, structured bullet points, discussion prompt",
  };

  const guide = platformGuides[platform.toLowerCase()] || platformGuides.youtube;

  const messages: LlmMessage[] = [
    {
      role: "system",
      content: `You are an expert content creator and viral scriptwriter. Write a viral script for ${platform}. Guidelines: ${guide}.
Respond with JSON format matching this exact structure:
{
  "title": "Title here",
  "hook": "Hook sentence (0-5s)",
  "bodyScript": "Main script with scene directions in brackets",
  "cta": "Call to action sentence",
  "script": "Full combined script",
  "tags": "#hashtag1 #hashtag2 #hashtag3",
  "description": "Post description with CTA"
}`,
    },
    {
      role: "user",
      content: `Topic: ${topic}`,
    },
  ];

  try {
    const res = await routeLlm(messages);
    const jsonMatch = res.text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        script: parsed.script || res.text,
        title: parsed.title || topic,
        hook: parsed.hook || `Discover why ${topic} is changing everything.`,
        bodyScript: parsed.bodyScript || res.text,
        cta: parsed.cta || "Follow for more AI and business insights!",
        tags: parsed.tags || "#AI #Business #Innovation",
        description: parsed.description || `Everything you need to know about ${topic}.`,
      };
    }
  } catch (e) {
    console.error("Script generation fallback:", e);
  }

  return {
    script: `[HOOK]\nStop scrolling! If you care about ${topic}, here is what you need to know right now.\n\n[BODY]\nFirst, ${topic} is reshaping how businesses operate in 2026. Second, those who automate earlier gain a massive competitive edge.\n\n[CTA]\nDrop a comment if you want a complete step-by-step breakdown!`,
    title: `How ${topic} Changes Everything`,
    hook: `Stop scrolling! If you care about ${topic}, here is what you need to know right now.`,
    bodyScript: `First, ${topic} is reshaping how businesses operate in 2026. Second, those who automate earlier gain a massive competitive edge.`,
    cta: `Drop a comment if you want a complete step-by-step breakdown!`,
    tags: `#${topic.replace(/\s+/g, "")} #Automation #JarvisOS`,
    description: `A quick breakdown of ${topic} and how to stay ahead.`,
  };
}

export async function searchPexels(query: string, count: number = 3): Promise<{ query: string; videoUrl: string; previewImage: string }[]> {
  const pexelsKey = getEnvVar("PEXELS_API_KEY");
  if (!pexelsKey) {
    return [
      {
        query,
        videoUrl: "https://images.pexels.com/videos/3195394/free-video-3195394.jpg",
        previewImage: "https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg",
      },
    ];
  }

  try {
    const resp = await fetch(`https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&per_page=${count}`, {
      headers: { Authorization: pexelsKey },
    });

    if (resp.ok) {
      const data = await resp.json();
      const videos = data.videos || [];
      return videos.map((v: Record<string, unknown>) => {
        const files = (v.video_files as Record<string, unknown>[]) || [];
        const hdFile = files.find((f) => f.quality === "hd") || files[0];
        return {
          query,
          videoUrl: (hdFile?.link as string) || "",
          previewImage: (v.image as string) || "",
        };
      });
    }
  } catch (e) {
    console.error("Pexels search error:", e);
  }

  return [
    {
      query,
      videoUrl: "https://images.pexels.com/videos/3195394/free-video-3195394.jpg",
      previewImage: "https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg",
    },
  ];
}

export function getEditingInstructions(project: Partial<ContentPipelineProject>): string {
  const platform = project.platform || "youtube";
  const bestTimes: Record<string, string> = {
    youtube: "Weekdays 2:00 PM – 4:00 PM EST, Weekends 9:00 AM EST",
    tiktok: "Tuesday 9:00 AM, Thursday 12:00 PM, Friday 7:00 PM EST",
    instagram: "Monday–Friday 11:00 AM – 1:00 PM EST",
    linkedin: "Tuesday–Thursday 8:00 AM – 10:00 AM EST",
  };

  return `🎬 CapCut / DaVinci Editing Workflow for "${project.title || "Content Project"}":

1. Project Setup:
   - Aspect Ratio: ${platform === "youtube" ? "16:9 Widescreen (1080p)" : "9:16 Vertical (1080x1920)"}
   - Target Frame Rate: 30 fps or 60 fps

2. Cut & Voiceover Sync:
   - Place Voiceover audio track on Audio 1
   - Cut dead pauses (>0.3s) for maximum pacing
   - Add background music at -18dB under voiceover

3. B-Roll Footage Matching:
   - Match stock footage segments to script hook and body callouts
   - Transition between shots every 2.5 - 4.0 seconds to maintain retention

4. Captions & Visual FX:
   - Enable Auto-Captions (Style: Bold Yellow/White, Center/Lower-third)
   - Add sound effect (Whoosh/Pop) on text pop-ups

5. Optimal Publishing Schedule:
   - Recommended Upload Time for ${platform.toUpperCase()}: ${bestTimes[platform.toLowerCase()] || bestTimes.youtube}`;
}

export async function createContentPipeline(topic: string, platform: string = "youtube"): Promise<ContentPipelineProject> {
  const scriptData = await generateScript(topic, platform);
  const pexelsFootage = await searchPexels(topic, 3);
  const editingInstructions = getEditingInstructions({ title: scriptData.title, platform });

  const project: ContentPipelineProject = {
    id: crypto.randomUUID(),
    title: scriptData.title,
    topic,
    platform,
    status: "scripted",
    script: scriptData.script,
    hook: scriptData.hook,
    bodyScript: scriptData.bodyScript,
    cta: scriptData.cta,
    description: scriptData.description,
    tags: scriptData.tags,
    pexelsFootage,
    editingInstructions,
    bestPublishTime: "Weekdays 2:00 PM EST",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const projects = readLocalJson<ContentPipelineProject>("content-pipeline-projects.json");
  projects.push(project);
  writeLocalJson("content-pipeline-projects.json", projects);

  return project;
}

export function getContentPipelineProjects(): ContentPipelineProject[] {
  return readLocalJson<ContentPipelineProject>("content-pipeline-projects.json");
}
