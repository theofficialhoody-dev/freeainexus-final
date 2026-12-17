import { ZeroCostRecipe } from '../types/radar';

export const ZERO_COST_RECIPES: ZeroCostRecipe[] = [
  {
    id: 'ship-web-app',
    title: 'Ship a Web App',
    badge: '$0/mo',
    summary:
      'Go from blank folder to a deployed, AI-powered web application with zero monthly subscriptions or credit cards.',
    steps: [
      {
        stepNumber: 1,
        toolName: 'Freebuff',
        role: 'Write code',
        url: 'https://freebuff.com',
        freeNote: '100% Free CLI',
        prompt:
          'Scaffold a responsive React + TypeScript landing page with clean dark-mode Tailwind CSS and zero external bloat.',
      },
      {
        stepNumber: 2,
        toolName: 'Google AI Studio',
        role: 'Free Gemini API',
        url: 'https://aistudio.google.com',
        freeNote: 'Free API Key',
        prompt:
          'Generate a server-side @google/genai helper using gemini-2.5-flash with strict JSON output and rate-limit error handling.',
      },
      {
        stepNumber: 3,
        toolName: 'Cloudflare',
        role: 'Deploy live',
        url: 'https://pages.cloudflare.com',
        freeNote: 'Unlimited Bandwidth',
        prompt:
          'npm run build && npx wrangler pages deploy dist --project-name=my-free-ai-app',
      },
    ],
  },
  {
    id: 'local-private-ai',
    title: 'Local Private AI',
    badge: '$0 Forever',
    summary:
      'Run frontier open-weight coding and chat models completely offline on your own machine—zero telemetry, zero limits.',
    steps: [
      {
        stepNumber: 1,
        toolName: 'Ollama',
        role: 'Run local models',
        url: 'https://ollama.com',
        freeNote: 'MIT Local Runtime',
        prompt: 'ollama pull qwen2.5-coder:7b && ollama serve',
      },
      {
        stepNumber: 2,
        toolName: 'Open WebUI',
        role: 'ChatGPT interface',
        url: 'https://github.com/open-webui/open-webui',
        freeNote: 'Self-Hosted UI',
        prompt:
          'pip install open-webui && open-webui serve # Connect to http://localhost:11434 for private doc RAG',
      },
      {
        stepNumber: 3,
        toolName: 'Cline',
        role: 'Local VS Code agent',
        url: 'https://cline.bot',
        freeNote: 'Open Source IDE Agent',
        prompt:
          'In Cline settings select API Provider: Ollama -> Base URL: http://localhost:11434 -> Model: qwen2.5-coder:7b',
      },
    ],
  },
  {
    id: 'produce-music-video',
    title: 'Produce a Music Video',
    badge: '$0',
    summary:
      'Compose an original vocal track, clean stems offline, and animate synchronized cinema scenes using free daily tiers.',
    steps: [
      {
        stepNumber: 1,
        toolName: 'Suno',
        role: 'Generate track',
        url: 'https://suno.com',
        freeNote: '50 Free Credits/Day',
        prompt:
          '[Verse] Atmospheric midnight synthwave, 108 BPM, crisp analog bassline, emotive chorus hook, clean studio mix.',
      },
      {
        stepNumber: 2,
        toolName: 'Audacity OpenVINO',
        role: 'Clean stems',
        url: 'https://www.audacityteam.org/download/',
        freeNote: '100% Local Audio AI',
        prompt:
          'Effect -> OpenVINO AI Effects -> Music Separation (4-stem) to isolate vocals and punch up drums offline.',
      },
      {
        stepNumber: 3,
        toolName: 'Kling AI',
        role: 'Animate scenes',
        url: 'https://klingai.com',
        freeNote: '66 Free Credits/Day',
        prompt:
          'Slow 5-second dolly zoom over rain-slicked neon alley at dusk, steady camera, 24fps anamorphic lens flare.',
      },
    ],
  },
  {
    id: 'deep-research-study',
    title: 'Deep Research & Study',
    badge: '$0',
    summary:
      'Verify live web sources, synthesize 50+ PDFs with exact page citations, and draft privately without account tracking.',
    steps: [
      {
        stepNumber: 1,
        toolName: 'Perplexity',
        role: 'Live sources',
        url: 'https://www.perplexity.ai',
        freeNote: 'Cited Web Search',
        prompt:
          'Find the 5 most cited primary papers and official benchmarks on [Topic] from 2025-2026 with direct URLs.',
      },
      {
        stepNumber: 2,
        toolName: 'NotebookLM',
        role: 'Synthesize PDFs',
        url: 'https://notebooklm.google.com',
        freeNote: '50 Sources Free',
        prompt:
          'Cross-reference all uploaded PDFs, highlight contradictions, and build a cited 10-bullet study brief.',
      },
      {
        stepNumber: 3,
        toolName: 'Duck.ai',
        role: 'Private drafting',
        url: 'https://duck.ai',
        freeNote: 'No Sign-Up Chat',
        prompt:
          'Rewrite these verified research bullets into a clear, jargon-free executive brief with zero fluff.',
      },
    ],
  },
];
