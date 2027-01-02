export interface HumanGoalStep {
  stepNumber: 1 | 2 | 3;
  role: string;
  toolId: string;
}

export interface HumanGoal {
  id: string;
  /** Short vivid label rendered inside "I want to [label] for $0." */
  label: string;
  /** Concise 1-sentence plain-English intro shown inside the Hero Spotlight */
  summary: string;
  /** Primary tool ID used for launch CTA & fallback metadata */
  primaryToolId: string;
  /** Tailored starter prompt for this exact goal */
  starterPrompt: string;
  /** Optional 2-to-3 step $0 Tool Chain for ambitious creative/builder goals */
  steps?: HumanGoalStep[];
}

export const HUMAN_GOALS: HumanGoal[] = [
  // --- 12 Multi-Tool $0 Stack Recipes (Ambitious Projects) ---
  {
    id: 'build-a-rocket',
    label: 'Build a Rocket',
    summary:
      'Combine physics research, simulation code, and concept visuals in one zero-cost engineering stack.',
    primaryToolId: 'notebooklm',
    starterPrompt:
      'Break down the stages, thrust-to-weight math, and stability checks needed to design a safe model rocket. Include a parts checklist, fin geometry notes, and a simple Python script to estimate apogee altitude.',
    steps: [
      { stepNumber: 1, role: 'Research physics', toolId: 'notebooklm' },
      { stepNumber: 2, role: 'Simulate trajectory', toolId: 'google-ai-studio' },
      { stepNumber: 3, role: 'Render concepts', toolId: 'google-whisk-imagefx' },
    ],
  },
  {
    id: 'design-a-video-game',
    label: 'Design a Video Game',
    summary:
      'Go from blank screen to playable indie prototype with free code, art, and original music.',
    primaryToolId: 'cline-openrouter-free',
    starterPrompt:
      'Help me build a cozy 2D browser game in HTML5 Canvas where a tiny fox collects glowing fireflies in a rainy forest. Start with smooth movement, collisions, a score counter, and a clean restart loop.',
    steps: [
      { stepNumber: 1, role: 'Code gameplay', toolId: 'cline-openrouter-free' },
      { stepNumber: 2, role: 'Create game art', toolId: 'google-whisk-imagefx' },
      { stepNumber: 3, role: 'Compose soundtrack', toolId: 'riffusion' },
    ],
  },
  {
    id: 'launch-a-youtube-channel',
    label: 'Launch a YouTube Channel',
    summary:
      'Research breakout topics, design clickable thumbnails, and generate clean narration without monthly fees.',
    primaryToolId: 'perplexity-free',
    starterPrompt:
      'Give me 10 high-curiosity YouTube video ideas for a beginner channel about everyday tech tips. For the strongest idea, write a punchy 20-second hook, a crisp outline, and 3 title options.',
    steps: [
      { stepNumber: 1, role: 'Research topics', toolId: 'perplexity-free' },
      { stepNumber: 2, role: 'Design thumbnails', toolId: 'ideogram-free' },
      { stepNumber: 3, role: 'Record voiceover', toolId: 'kokoro-piper-tts' },
    ],
  },
  {
    id: 'code-a-full-stack-app',
    label: 'Code a Full-Stack App',
    summary:
      'Ship a complete web app with an AI builder, serverless inference, and automated workflows.',
    primaryToolId: 'freebuff',
    starterPrompt:
      'Build a clean habit tracker web app with a calm dark UI, daily streaks, quick add/delete controls, and automatic local saving. Keep the code modular, responsive on mobile, and ready to deploy.',
    steps: [
      { stepNumber: 1, role: 'Build the app', toolId: 'freebuff' },
      { stepNumber: 2, role: 'Add serverless AI', toolId: 'cloudflare-workers-ai' },
      { stepNumber: 3, role: 'Automate tasks', toolId: 'n8n' },
    ],
  },
  {
    id: 'make-a-lo-fi-album',
    label: 'Make a Lo-Fi Album',
    summary:
      'Produce a cohesive chill EP—generate warm beats, polish the mix, and design vinyl-ready cover art.',
    primaryToolId: 'suno-free',
    starterPrompt:
      'Create a warm, nostalgic lo-fi hip-hop beat at 78 BPM with dusty Rhodes chords, gentle vinyl crackle, soft rain ambience, and a relaxed boom-bap drum groove ideal for late-night studying.',
    steps: [
      { stepNumber: 1, role: 'Generate beats', toolId: 'suno-free' },
      { stepNumber: 2, role: 'Mix & master', toolId: 'audacity-openvino' },
      { stepNumber: 3, role: 'Design cover art', toolId: 'ideogram-free' },
    ],
  },
  {
    id: 'start-a-podcast',
    label: 'Start a Podcast',
    summary:
      'Plan sharper episodes, clean up your audio locally, and turn every recording into instant transcripts.',
    primaryToolId: 'chatgpt-free',
    starterPrompt:
      'Outline a 20-minute first podcast episode introducing why curious people love learning by building small projects. Include an engaging cold open, 4 talking points, and a warm sign-off CTA.',
    steps: [
      { stepNumber: 1, role: 'Script episodes', toolId: 'chatgpt-free' },
      { stepNumber: 2, role: 'Edit clean audio', toolId: 'audacity-openvino' },
      { stepNumber: 3, role: 'Auto-transcribe', toolId: 'faster-whisper' },
    ],
  },
  {
    id: 'build-an-ai-automation',
    label: 'Build an AI Automation',
    summary:
      'Chain visual workflows, blazing-fast inference, and app triggers to put repetitive chores on autopilot.',
    primaryToolId: 'dify',
    starterPrompt:
      'Design a simple workflow that takes incoming feedback emails, sorts them into bugs, ideas, or praise, summarizes the key ask in one line, and posts a clean daily digest to my team.',
    steps: [
      { stepNumber: 1, role: 'Design workflow', toolId: 'dify' },
      { stepNumber: 2, role: 'Fast AI engine', toolId: 'groqcloud-free' },
      { stepNumber: 3, role: 'Connect apps', toolId: 'activepieces' },
    ],
  },
  {
    id: 'create-an-animated-short',
    label: 'Create an Animated Short',
    summary:
      'Storyboard atmospheric frames, bring them to life with AI motion, and score the finale for free.',
    primaryToolId: 'google-whisk-imagefx',
    starterPrompt:
      'Generate a cinematic storyboard frame: a quiet paper-lantern alley in Kyoto at twilight, warm amber reflections on wet cobblestones, soft mist, Studio-quality lighting, widescreen 16:9.',
    steps: [
      { stepNumber: 1, role: 'Storyboard art', toolId: 'google-whisk-imagefx' },
      { stepNumber: 2, role: 'Animate scenes', toolId: 'kling-ai-free' },
      { stepNumber: 3, role: 'Score soundtrack', toolId: 'udio-free' },
    ],
  },
  {
    id: 'launch-a-side-hustle',
    label: 'Launch a Side Hustle',
    summary:
      'Validate demand fast, build a crisp storefront or landing page, and craft launch graphics for $0.',
    primaryToolId: 'perplexity-free',
    starterPrompt:
      'Research 5 underserved weekend side-hustle ideas that can be launched online with zero upfront budget. Include target audience, first-customer strategy, and realistic pricing for each.',
    steps: [
      { stepNumber: 1, role: 'Validate demand', toolId: 'perplexity-free' },
      { stepNumber: 2, role: 'Build landing page', toolId: 'dyad' },
      { stepNumber: 3, role: 'Create graphics', toolId: 'microsoft-designer' },
    ],
  },
  {
    id: 'write-and-illustrate-a-book',
    label: 'Write & Illustrate a Book',
    summary:
      'Keep your story lore grounded, draft vivid chapters, and generate print-ready cover art without spending a dime.',
    primaryToolId: 'claude-free',
    starterPrompt:
      'Write the opening 250 words of a heartwarming sci-fi novella about a retired lighthouse keeper who receives a mysterious weather forecast from 40 years in the future. Keep the tone cinematic and grounded.',
    steps: [
      { stepNumber: 1, role: 'Draft chapters', toolId: 'claude-free' },
      { stepNumber: 2, role: 'Organize lore', toolId: 'notebooklm' },
      { stepNumber: 3, role: 'Illustrate cover', toolId: 'ideogram-free' },
    ],
  },
  {
    id: 'build-a-voice-assistant',
    label: 'Build a Voice Assistant',
    summary:
      'Assemble a 100% private local voice loop: fast speech-to-text, offline reasoning, and crisp spoken replies.',
    primaryToolId: 'faster-whisper',
    starterPrompt:
      'Give me a clean architecture checklist to connect Faster-Whisper, a local Ollama model, and Kokoro TTS into a low-latency desktop voice assistant that works completely offline.',
    steps: [
      { stepNumber: 1, role: 'Hear speech', toolId: 'faster-whisper' },
      { stepNumber: 2, role: 'Think offline', toolId: 'ollama' },
      { stepNumber: 3, role: 'Speak replies', toolId: 'kokoro-piper-tts' },
    ],
  },
  {
    id: 'make-a-music-video',
    label: 'Make a Music Video',
    summary:
      'Compose an original track, generate kinetic visual loops, and upscale every frame to razor-sharp clarity.',
    primaryToolId: 'riffusion',
    starterPrompt:
      'Write an upbeat indie-electronic instrumental prompt with shimmering analog synths, punchy acoustic drums, a catchy bassline, and a soaring bridge suited for neon night-drive visuals.',
    steps: [
      { stepNumber: 1, role: 'Compose track', toolId: 'riffusion' },
      { stepNumber: 2, role: 'Generate motion', toolId: 'hailuo-ai-free' },
      { stepNumber: 3, role: 'Upscale to 4K', toolId: 'upscayl' },
    ],
  },

  // --- 12 Crisp Single-Tool Everyday Quick Starts ---
  {
    id: 'summarize-a-long-pdf',
    label: 'Summarize a Long PDF',
    summary:
      'Upload a dense PDF or research paper and get clear, source-cited takeaways in seconds—zero credit card.',
    primaryToolId: 'notebooklm',
    starterPrompt:
      'Summarize the 5 most important takeaways from this document in plain English, highlight any surprising numbers or dates, and give me 3 practical action items.',
  },
  {
    id: 'fix-my-resume',
    label: 'Fix My Resume',
    summary:
      'Tighten weak bullet points into clear, measurable wins tailored to the exact role you want.',
    primaryToolId: 'chatgpt-free',
    starterPrompt:
      'Rewrite the 5 bullet points below so each one starts with a strong action verb, removes fluff, and highlights clear real-world impact without exaggerating my experience.',
  },
  {
    id: 'write-a-confident-email',
    label: 'Write a Confident Email',
    summary:
      'Draft warm, direct emails that get replies—without sounding stiff, robotic, or overly apologetic.',
    primaryToolId: 'claude-free',
    starterPrompt:
      'Write a short, friendly, confident follow-up email checking in on a project timeline. Keep it under 90 words, sound completely natural, and end with one clear next step.',
  },
  {
    id: 'plan-a-weekend-trip',
    label: 'Plan a Weekend Trip',
    summary:
      'Build a realistic 48-hour itinerary with real neighborhood picks, budget estimates, and cited local tips.',
    primaryToolId: 'perplexity-free',
    starterPrompt:
      'Plan a relaxed 2-day weekend getaway on a modest budget. Include coffee spots, one scenic walk, low-stress dinner picks, and smart timing so nothing feels rushed.',
  },
  {
    id: 'run-offline-ai',
    label: 'Run Offline AI',
    summary:
      'Download and chat with open-source AI models right on your own laptop—private, unlimited, and $0 forever.',
    primaryToolId: 'ollama',
    starterPrompt:
      'Recommend the best lightweight open-source model to run smoothly on an 8GB or 16GB laptop with Ollama for everyday writing, coding help, and summarizing notes offline.',
  },
  {
    id: 'design-a-clean-logo',
    label: 'Design a Clean Logo',
    summary:
      'Generate crisp minimalist brand marks and legible typography straight from a short plain-English prompt.',
    primaryToolId: 'ideogram-free',
    starterPrompt:
      'Minimalist flat vector logo mark for a modern coffee roastery named "Northlight", clean geometric mountain silhouette integrated into a cup, crisp white on deep charcoal background.',
  },
  {
    id: 'research-any-topic',
    label: 'Research Any Topic',
    summary:
      'Compare peer-reviewed studies and extract trustworthy facts without wading through clickbait blogs.',
    primaryToolId: 'elicit',
    starterPrompt:
      'What does recent peer-reviewed research say about short afternoon naps and memory retention? Summarize the consensus, typical optimal duration, and key caveats.',
  },
  {
    id: 'generate-fresh-art',
    label: 'Generate Fresh Art',
    summary:
      'Mix scenes, subjects, and lighting styles visually to create striking original images in seconds.',
    primaryToolId: 'google-whisk-imagefx',
    starterPrompt:
      'Editorial illustration of a sunlit rooftop greenhouse overlooking a calm futuristic harbor at golden hour, warm pastel shadows, crisp architectural lines, peaceful mood.',
  },
  {
    id: 'turn-notes-into-code',
    label: 'Turn Notes into Code',
    summary:
      'Describe the tiny tool, calculator, or page you need and watch a free coding agent assemble it cleanly.',
    primaryToolId: 'freebuff',
    starterPrompt:
      'Turn these rough notes into a clean single-page trip packing checklist app where I can check items off, filter by category, and add custom reminders saved in my browser.',
  },
  {
    id: 'chat-privately-online',
    label: 'Chat Privately Online',
    summary:
      'Ask quick everyday questions with zero account sign-up and built-in privacy anonymization.',
    primaryToolId: 'duck-ai',
    starterPrompt:
      'Explain how index funds work in plain everyday language as if I am completely new to investing. Use one simple example and avoid Wall Street jargon.',
  },
  {
    id: 'brainstorm-gift-ideas',
    label: 'Brainstorm Gift Ideas',
    summary:
      'Skip generic gift cards with thoughtful, budget-friendly suggestions matched to someone’s real hobbies.',
    primaryToolId: 'google-gemini-web',
    starterPrompt:
      'Suggest 8 thoughtful gift ideas under $40 for a friend who loves cooking cozy weeknight meals, drinking loose-leaf tea, and reading short fiction.',
  },
  {
    id: 'transcribe-a-recording',
    label: 'Transcribe a Recording',
    summary:
      'Convert voice memos, lectures, or interviews into clean searchable text right on your own computer.',
    primaryToolId: 'faster-whisper',
    starterPrompt:
      'Show me the simplest command to transcribe an audio recording named "meeting.m4a" into a clean timestamped text file locally using Faster-Whisper.',
  },
];

/**
 * Fisher-Yates shuffle returning a fresh randomized order of goals.
 * Optionally avoids placing `avoidFirstId` at index 0 so reshuffling never repeats back-to-back.
 */
export function shuffleGoals(
  goals: HumanGoal[],
  avoidFirstId?: string
): HumanGoal[] {
  const deck = [...goals];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  if (avoidFirstId && deck.length > 1 && deck[0].id === avoidFirstId) {
    [deck[0], deck[1]] = [deck[1], deck[0]];
  }
  return deck;
}

/**
 * Curated 14 multi-tool $0 workflows used by the search bar "↻ Shuffle" button.
 * Every goal includes 2-to-3 real tool IDs from src/data/models.json.
 */
export const SHUFFLE_WORKFLOWS: (HumanGoal & { steps: HumanGoalStep[] })[] = [
  {
    id: 'turn-pdf-into-cited-podcast',
    label: 'Turn Any PDF into a Cited Podcast',
    summary:
      'Upload a dense PDF, turn cited takeaways into a crisp spoken episode, and polish audio locally for $0.',
    primaryToolId: 'notebooklm',
    starterPrompt:
      'Turn this [PDF or research paper] into a tight 8-minute two-host podcast script for [target audience] with source-cited facts, a punchy hook, and 3 takeaways.',
    steps: [
      { stepNumber: 1, role: 'Extract cited script', toolId: 'notebooklm' },
      { stepNumber: 2, role: 'Voice narration', toolId: 'kokoro-piper-tts' },
      { stepNumber: 3, role: 'Clean & master audio', toolId: 'audacity-openvino' },
    ],
  },
  {
    id: 'build-a-rocket',
    label: 'Build a Rocket for $0',
    summary:
      'Combine physics research, trajectory math, and concept renders for zero dollars.',
    primaryToolId: 'notebooklm',
    starterPrompt:
      'Break down the stages, thrust-to-weight math, and stability checks to design a safe [rocket class] model rocket for [target altitude]. Include a parts checklist, fin geometry notes, and a simple Python script to estimate apogee.',
    steps: [
      { stepNumber: 1, role: 'Research physics', toolId: 'notebooklm' },
      { stepNumber: 2, role: 'Simulate trajectory', toolId: 'google-ai-studio' },
      { stepNumber: 3, role: 'Render concepts', toolId: 'google-whisk-imagefx' },
    ],
  },
  {
    id: 'design-a-brand-logo',
    label: 'Design a Brand Logo',
    summary:
      'Explore crisp brand concepts, generate legible typography marks, and sharpen final assets.',
    primaryToolId: 'ideogram-free',
    starterPrompt:
      'Minimalist flat vector logo mark for [brand name] in a [visual style] aesthetic, clean geometric icon with balanced negative space, crisp mark on deep obsidian background for [audience].',
    steps: [
      { stepNumber: 1, role: 'Generate logo marks', toolId: 'ideogram-free' },
      { stepNumber: 2, role: 'Build mockups', toolId: 'microsoft-designer' },
      { stepNumber: 3, role: 'Upscale crisp PNG', toolId: 'upscayl' },
    ],
  },
  {
    id: 'code-a-retro-game',
    label: 'Code a Retro Game',
    summary:
      'Build a playable pixel-style browser game with free coding, art sprites, and chiptune audio.',
    primaryToolId: 'cline-openrouter-free',
    starterPrompt:
      'Build a crisp [game genre] retro arcade game in a single HTML5 Canvas page with responsive controls, [art style] sprites, progressive speed levels, a high-score tracker, and an instant replay button.',
    steps: [
      { stepNumber: 1, role: 'Code gameplay', toolId: 'cline-openrouter-free' },
      { stepNumber: 2, role: 'Create retro art', toolId: 'google-whisk-imagefx' },
      { stepNumber: 3, role: 'Generate chiptunes', toolId: 'riffusion' },
    ],
  },
  {
    id: 'write-a-short-film-script',
    label: 'Write a Short Film Script',
    summary:
      'Draft cinematic dialogue, storyboard key frames, and animate teaser shots with zero budget.',
    primaryToolId: 'claude-free',
    starterPrompt:
      'Write a tight 3-minute [genre] short film script about [premise] set in [location]. Keep dialogue sharp, natural, and visually driven.',
    steps: [
      { stepNumber: 1, role: 'Write screenplay', toolId: 'claude-free' },
      { stepNumber: 2, role: 'Storyboard frames', toolId: 'google-whisk-imagefx' },
      { stepNumber: 3, role: 'Animate teaser', toolId: 'kling-ai-free' },
    ],
  },
  {
    id: 'clean-up-audio-tracks',
    label: 'Clean Up Audio Tracks',
    summary:
      'Strip background hum locally, generate accurate transcripts, and polish final recordings free.',
    primaryToolId: 'audacity-openvino',
    starterPrompt:
      'Walk me through a fast 3-step cleanup chain in Audacity OpenVINO to remove [audio issue] from my [recording type], balance vocals to podcast loudness, and export a crisp local transcript.',
    steps: [
      { stepNumber: 1, role: 'Denoise & master', toolId: 'audacity-openvino' },
      { stepNumber: 2, role: 'Auto-transcribe', toolId: 'faster-whisper' },
    ],
  },
  {
    id: 'launch-a-youtube-channel',
    label: 'Launch a YouTube Channel',
    summary:
      'Find high-curiosity topics, design clickable thumbnails, and voice clean intros for $0.',
    primaryToolId: 'perplexity-free',
    starterPrompt:
      'Give me 10 beginner-friendly YouTube video ideas around [channel niche] for [target audience]. For the strongest idea, write a 20-second hook, tight outline, and 3 title options.',
    steps: [
      { stepNumber: 1, role: 'Research topics', toolId: 'perplexity-free' },
      { stepNumber: 2, role: 'Design thumbnails', toolId: 'ideogram-free' },
      { stepNumber: 3, role: 'Record voiceover', toolId: 'kokoro-piper-tts' },
    ],
  },
  {
    id: 'code-a-full-stack-app',
    label: 'Code a Full-Stack App',
    summary:
      'Ship a complete web app with an AI builder, serverless AI inference, and workflow glue.',
    primaryToolId: 'freebuff',
    starterPrompt:
      'Build a clean [app idea] web app in a [visual style] dark UI for [target user], with quick add/delete controls and automatic local saving. Keep the code modular and mobile-ready.',
    steps: [
      { stepNumber: 1, role: 'Build the app', toolId: 'freebuff' },
      { stepNumber: 2, role: 'Add serverless AI', toolId: 'cloudflare-workers-ai' },
      { stepNumber: 3, role: 'Automate tasks', toolId: 'n8n' },
    ],
  },
  {
    id: 'make-a-lo-fi-album',
    label: 'Make a Lo-Fi Album',
    summary:
      'Generate warm study beats, polish the final mix locally, and craft vinyl-ready cover art.',
    primaryToolId: 'suno-free',
    starterPrompt:
      'Create a warm, nostalgic lo-fi beat at [tempo BPM] with [lead instrument], gentle rain ambience, soft vinyl crackle, and a relaxed drum groove made for [mood or activity].',
    steps: [
      { stepNumber: 1, role: 'Generate beats', toolId: 'suno-free' },
      { stepNumber: 2, role: 'Mix & master', toolId: 'audacity-openvino' },
      { stepNumber: 3, role: 'Cover artwork', toolId: 'ideogram-free' },
    ],
  },
  {
    id: 'build-an-ai-automation',
    label: 'Build an AI Automation',
    summary:
      'Chain visual AI workflows, blazing-fast free inference, and app triggers on autopilot.',
    primaryToolId: 'dify',
    starterPrompt:
      'Design a simple workflow that takes incoming [input source], classifies each into [categories], summarizes the core ask in one line, and posts a daily digest.',
    steps: [
      { stepNumber: 1, role: 'Design workflow', toolId: 'dify' },
      { stepNumber: 2, role: 'Fast AI engine', toolId: 'groqcloud-free' },
      { stepNumber: 3, role: 'Connect apps', toolId: 'activepieces' },
    ],
  },
  {
    id: 'launch-a-side-hustle',
    label: 'Launch a Side Hustle',
    summary:
      'Validate demand quickly, build a crisp landing page, and produce launch graphics for free.',
    primaryToolId: 'perplexity-free',
    starterPrompt:
      'Research 5 underserved weekend side-hustle ideas in [niche] for [target audience] that can launch online with zero upfront budget. Include first-customer plan and simple pricing.',
    steps: [
      { stepNumber: 1, role: 'Validate demand', toolId: 'perplexity-free' },
      { stepNumber: 2, role: 'Build landing page', toolId: 'dyad' },
      { stepNumber: 3, role: 'Launch graphics', toolId: 'microsoft-designer' },
    ],
  },
  {
    id: 'build-a-private-voice-assistant',
    label: 'Build a Private Voice Assistant',
    summary:
      'Assemble an offline voice loop: speech-to-text, private reasoning, and natural spoken replies.',
    primaryToolId: 'faster-whisper',
    starterPrompt:
      'Give me a concise architecture checklist to connect Faster-Whisper, a local Ollama model, and Kokoro TTS into a fast offline voice assistant on [operating system] for [main use case].',
    steps: [
      { stepNumber: 1, role: 'Hear speech', toolId: 'faster-whisper' },
      { stepNumber: 2, role: 'Think offline', toolId: 'ollama' },
      { stepNumber: 3, role: 'Speak replies', toolId: 'kokoro-piper-tts' },
    ],
  },
  {
    id: 'write-and-illustrate-a-book',
    label: 'Write & Illustrate a Book',
    summary:
      'Draft chapters, keep world-building grounded in your notes, and design crisp cover art.',
    primaryToolId: 'claude-free',
    starterPrompt:
      'Write the opening 250 words of a [genre] novella about [main character] who discovers [central twist]. Keep the tone vivid, atmospheric, and grounded.',
    steps: [
      { stepNumber: 1, role: 'Draft chapters', toolId: 'claude-free' },
      { stepNumber: 2, role: 'Organize lore', toolId: 'notebooklm' },
      { stepNumber: 3, role: 'Cover design', toolId: 'ideogram-free' },
    ],
  },
  {
    id: 'make-a-music-video',
    label: 'Make a Music Video',
    summary:
      'Compose an original track, animate kinetic loops, and upscale every frame to 4K locally.',
    primaryToolId: 'riffusion',
    starterPrompt:
      'Write an upbeat [music genre] instrumental prompt with [lead instruments] and a soaring bridge designed for [visual style] night-drive visuals.',
    steps: [
      { stepNumber: 1, role: 'Compose track', toolId: 'riffusion' },
      { stepNumber: 2, role: 'Animate loops', toolId: 'hailuo-ai-free' },
      { stepNumber: 3, role: 'Upscale to 4K', toolId: 'upscayl' },
    ],
  },
];

