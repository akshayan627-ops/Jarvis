import { routeLlm, type LlmMessage } from "@/lib/llm/router";
import { readLocalJson, writeLocalJson } from "@/lib/local-store";

export interface ContentProject {
  id: string;
  title: string;
  type: string; // video | blog | social_post
  platform: string; // youtube | tiktok | instagram | twitter | linkedin | all
  status: string; // draft | generating | editing | ready | published
  script: string;
  description: string;
  aiVideoUrl: string;
  aiVideoProvider: string;
  compiledVideoUrl: string;
  backgroundMusicUrl: string;
  tags: string;
  publishedUrls: Record<string, string>;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export async function generateVideoScript(topic: string, platform: string): Promise<{ script: string; title: string; tags: string; description: string }> {
  const platformGuides: Record<string, string> = {
    youtube: "Long-form (8-15 min), hook in first 5 seconds, clear chapters, strong CTA to subscribe",
    tiktok: "Short-form (30-60 sec), trending hook, fast cuts, text overlay, viral potential",
    instagram: "Reel format (30-90 sec), visually striking, stories-friendly, engagement-focused",
    twitter: "Short clip (under 2 min), shareable, controversial or educational angle",
    linkedin: "Professional (2-5 min), thought leadership, industry insights, B2B appeal",
  };

  const guide = platformGuides[platform.toLowerCase()] || platformGuides.youtube;

  const messages: LlmMessage[] = [
    {
      role: "system",
      content: `You are a viral content strategist. Create a detailed video script optimized for ${platform}. Guidelines: ${guide}. Include: a hook, main content, and CTA. Format with scene descriptions in [brackets] and spoken text in plain text. Make it as viral as possible. Also suggest a title, description, and hashtags.`,
    },
    {
      role: "user",
      content: `Create a viral video script about: ${topic}`,
    },
  ];

  const result = await routeLlm(messages);

  // Parse the script
  const script = result.text;
  const titleMatch = script.match(/title[:\s]+(.+)/i);
  const title = titleMatch?.[1]?.trim() || topic;
  const tagsMatch = script.match(/hashtags?[:\s]+(.+)/i);
  const tags = tagsMatch?.[1]?.trim() || "";
  const descMatch = script.match(/description[:\s]+(.+)/i);
  const description = descMatch?.[1]?.trim() || `Discover ${topic} - watch now!`;

  return { script, title, tags, description };
}

export async function createContentProject(params: {
  topic: string;
  platform: string;
  type: string;
}): Promise<ContentProject> {
  const { script, title, tags, description } = await generateVideoScript(params.topic, params.platform);

  const project: ContentProject = {
    id: crypto.randomUUID(),
    title,
    type: params.type || "video",
    platform: params.platform || "youtube",
    status: "draft",
    script,
    description,
    aiVideoUrl: "",
    aiVideoProvider: "",
    compiledVideoUrl: "",
    backgroundMusicUrl: "",
    tags,
    publishedUrls: {},
    metadata: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const projects = readLocalJson<ContentProject>("content-projects.json");
  projects.push(project);
  writeLocalJson("content-projects.json", projects);

  return project;
}

export function getContentProjects(): ContentProject[] {
  return readLocalJson<ContentProject>("content-projects.json");
}

export function updateContentProject(id: string, updates: Partial<ContentProject>): ContentProject | null {
  const projects = readLocalJson<ContentProject>("content-projects.json");
  const idx = projects.findIndex((p) => p.id === id);
  if (idx === -1) return null;

  projects[idx] = { ...projects[idx], ...updates, updatedAt: new Date().toISOString() };
  writeLocalJson("content-projects.json", projects);
  return projects[idx];
}

export function getPublishingInstructions(project: ContentProject): string {
  return `📋 Content Publishing Checklist for "${project.title}"

🎬 STEP 1: Generate Video
- Use your AI video tool (Runway, Pika, HeyGen, etc.)
- Use the script below
- Upload the generated video URL back to Jarvis

🎵 STEP 2: Add Background Music
- Choose royalty-free music from YouTube Audio Library, Epidemic Sound, or Artlist
- Match the mood: upbeat for tutorials, dramatic for storytelling
- Keep music at 10-20% volume under voiceover

✂️ STEP 3: Compile & Edit
- Use CapCut, DaVinci Resolve, or Premiere Pro
- Add captions (auto-generate with CapCut)
- Add transitions between scenes
- Add end screen with CTA

📱 STEP 4: Post to All Platforms
- YouTube: Full video, optimized title & description
- TikTok: Short version, trending sounds
- Instagram Reels: Vertical format, hashtags
- Twitter/X: Short clip, thread with context
- LinkedIn: Professional angle, B2B hook

📊 STEP 5: Track Performance
- Jarvis will remind you to check analytics in 24h, 48h, 7 days

---

📝 SCRIPT:
${project.script}

🏷️ TAGS: ${project.tags}

📝 DESCRIPTION: ${project.description}

⚠️ Note: Browser automation for posting is available through the Browserbase integration. Set BROWSERBASE_API_KEY in .env.local to enable automated posting.
`;
}
