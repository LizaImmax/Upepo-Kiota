// Programme copy in one place, so it can be edited without touching the pages.
// Keep it factual: no invented numbers, people or outcomes.

/** Declined and withdrawn applications are deleted after this many months. */
export const RETENTION_MONTHS = 12;

export const STAGES = [
  {
    key: "explore",
    name: "Explore",
    summary: "Frame the problem and who has it. Try the idea in a focused sandbox and find out what you don't know yet.",
    outcomes: ["A one-page problem statement", "Five conversations with people who have the problem", "A list of your riskiest assumptions"],
  },
  {
    key: "build",
    name: "Build",
    summary: "Turn the idea into a working prototype, built in the open with peers and regular feedback.",
    outcomes: ["A working prototype or demo", "An architecture and cost review with a mentor", "A public repository or demo link"],
  },
  {
    key: "validate",
    name: "Validate",
    summary: "Put it in front of the people it's for. Stress-test the technology, the cost and the demand, and keep only what holds up.",
    outcomes: ["Real users trying the prototype", "Evidence for or against demand", "A security and cost check"],
  },
  {
    key: "launch",
    name: "Launch",
    summary: "Shape a clear path to market and a venture-ready plan, then present it at demo day.",
    outcomes: ["A venture-ready plan", "A demo day presentation", "A decision on the next step, including Upepo Ventures"],
  },
] as const;

export type StageKey = (typeof STAGES)[number]["key"] | "graduated";

export const STAGE_LABEL: Record<StageKey, string> = {
  explore: "Explore",
  build: "Build",
  validate: "Validate",
  launch: "Launch",
  graduated: "Graduated",
};

export const OFFERS = [
  "Validation support for promising technical concepts",
  "Technical review of your architecture, costs and security from people who build in the cloud",
  "Founder-friendly guidance on a clearer path to market",
  "Peers and collaborators from across the Upepo ecosystem",
  "A workspace to track your stage, milestones and mentor sessions",
  "A direct route to Upepo Ventures for acceleration and investment",
];

export const WHO = [
  "Learners whose lab or team project grew into something people want",
  "Researchers and students with a prototype that solves a real problem",
  "Open-source contributors whose project has found users",
  "Small teams with a technical idea and the will to test it honestly",
];

export const LOOK_FOR = [
  { title: "A real problem", body: "Who has it, how they cope today, and why that isn't good enough. Specific beats big." },
  { title: "Something that works", body: "A prototype, a demo, a repository or research results. It doesn't need to be polished; it needs to be real." },
  { title: "Honest learning", body: "What you tried, what failed and what you changed. Debug, then decide." },
];

export const FAQ = [
  {
    q: "What is Upepo Kiota?",
    a: "Kiota is Swahili for \"nest\". It is the Upepo ecosystem's incubator: it takes promising technical ideas from a first prototype to a venture-ready project. Upepo Ventures then handles acceleration and investment.",
  },
  {
    q: "Do I need to have done Upepo Labs or Upepo Teams first?",
    a: "No. Kiota is open to anyone with a promising technical idea. Learners who built something in a lab or a team project are especially welcome, and a verified Upepo Labs portfolio is a good way to show what you can build.",
  },
  {
    q: "Does it cost anything?",
    a: "Applying is free. If your project is invited into a cohort, we explain exactly what the programme involves before you decide anything.",
  },
  {
    q: "Do I need a registered company?",
    a: "No. Many good ventures start as a side project or a student prototype. Part of Kiota is working out whether, when and how to turn the work into a company.",
  },
  {
    q: "Who owns my idea?",
    a: "You do. Applying doesn't give Upepo any rights to your work, and Kiota does not take equity unless that is agreed separately, in writing, with legal advice.",
  },
  {
    q: "Who sees my application?",
    a: `Only you and the Kiota review team. It is kept confidential, and if you're not accepted it is deleted ${RETENTION_MONTHS} months after the decision. Share only what you're comfortable sharing, link to public material where you can, and never include passwords, API keys or private customer data.`,
  },
  {
    q: "How long until I hear back?",
    a: "You can follow your application's status in your workspace at any time, and we email you when a decision is made.",
  },
  {
    q: "What happens after Kiota?",
    a: "Projects that come out venture-ready can move on to Upepo Ventures for acceleration and investment, and to Upepo Studio for launch media. Others leave with a sharper idea, a tested prototype and a clear sense of what to do next.",
  },
];

export const PROJECT_STAGES = [
  { value: "idea", label: "An idea with early evidence" },
  { value: "prototype", label: "A working prototype" },
  { value: "first_users", label: "A prototype with first users" },
  { value: "regular_use", label: "Used regularly by real people" },
] as const;

export const TEAM_SIZES = [
  { value: "1", label: "Just me" },
  { value: "2", label: "2 people" },
  { value: "3-5", label: "3 to 5 people" },
  { value: "6+", label: "6 or more" },
] as const;

export const APP_STATUS_LABEL: Record<string, string> = {
  submitted: "Submitted",
  reviewing: "Being reviewed",
  shortlisted: "Shortlisted",
  accepted: "Accepted",
  declined: "Not this time",
  withdrawn: "Withdrawn",
};

export const ECOSYSTEM = {
  labs: "https://upepo-labs-2.immaxliza.workers.dev/",
  teams: "https://upepo-teams.vercel.app/",
  ventures: "https://upepo-ventures.vercel.app/",
  studio: "https://upepo-studio.vercel.app/",
  network: "https://upepo-network.vercel.app/",
};

/** Bump this when the participant agreement changes: founders are asked to accept it again. */
export const AGREEMENT_VERSION = "2026-12";

export const NEXT_STEP_LABEL: Record<"ventures" | "studio" | "independent" | "paused", string> = {
  ventures: "Upepo Ventures (acceleration and investment)",
  studio: "Upepo Studio (launch media)",
  independent: "Continuing independently",
  paused: "Paused",
};

export const MENTOR_AVAILABILITY = [
  { value: "1h-month", label: "About 1 hour a month" },
  { value: "2h-month", label: "About 2 hours a month" },
  { value: "4h-month", label: "About 4 hours a month" },
] as const;
