/**
 * The only place that knows about specific AI chat sites — the converter
 * itself (see ../converter) never imports this or references a site by name.
 * Add a new site by adding an entry here; nothing else needs to change.
 */
export interface AiSite {
  readonly name: string;
  readonly hosts: readonly string[];
}

export const AI_SITES: readonly AiSite[] = [
  { name: 'ChatGPT', hosts: ['chatgpt.com', 'chat.openai.com'] },
  { name: 'Claude', hosts: ['claude.ai'] },
  { name: 'Gemini', hosts: ['gemini.google.com'] },
];

export function aiSiteForHost(hostname: string): AiSite | undefined {
  return AI_SITES.find((site) => site.hosts.some((host) => hostname === host || hostname.endsWith(`.${host}`)));
}
