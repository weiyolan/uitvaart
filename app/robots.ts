import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/jsonld";

const PRIVATE = ["/studio", "/api/"];

/* AI assistants that fetch pages to answer or cite (ChatGPT search,
   Claude, Perplexity, …): always welcome, it is how the site shows up in AI answers. */
const AI_ANSWER_BOTS = [
  "OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User",
  "DuckAssistBot", "MistralAI-User", "Amazonbot",
];

/* Crawlers that collect content to TRAIN models. Allowed: the work gets known
   to the models. Set to false to opt the photos and texts out of training
   (does not affect Google/Bing search nor the answer bots above). */
const ALLOW_AI_TRAINING = true;
const AI_TRAINING_BOTS = [
  "GPTBot", "ClaudeBot", "Google-Extended", "Applebot-Extended", "CCBot", "Meta-ExternalAgent", "Bytespider", "cohere-training-data-crawler",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      /* A bot with its own group ignores "*", so each group repeats the private paths. */
      { userAgent: AI_ANSWER_BOTS, allow: "/", disallow: PRIVATE },
      ALLOW_AI_TRAINING
        ? { userAgent: AI_TRAINING_BOTS, allow: "/", disallow: PRIVATE }
        : { userAgent: AI_TRAINING_BOTS, disallow: "/" },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
