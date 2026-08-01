export interface ResearchResult {
  query: string;
  results: {
    title: string;
    url: string;
    content: string;
    score: number;
  }[];
  summary: string;
}

export async function tavilyResearch(query: string): Promise<ResearchResult> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) {
    return {
      query,
      results: [],
      summary: "TAVILY_API_KEY is required for research. Add it to .env.local to unlock live web research.",
    };
  }

  try {
    const resp = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        query,
        search_depth: "advanced",
        include_answer: true,
        max_results: 5,
      }),
    });

    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`Tavily error: ${resp.status} ${errText}`);
    }

    const data = await resp.json();
    return {
      query,
      results: (data.results || []).map((r: Record<string, unknown>) => ({
        title: r.title as string || "",
        url: r.url as string || "",
        content: r.content as string || "",
        score: r.score as number || 0,
      })),
      summary: data.answer || "Research complete. See results for details.",
    };
  } catch (error) {
    return {
      query,
      results: [],
      summary: `Research failed: ${error instanceof Error ? error.message : "Unknown error"}`,
    };
  }
}
