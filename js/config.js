// Fill in to connect Supabase (Project Settings > API). Leave blank to run in Demo Mode
// (data lives in this browser's localStorage and starts with your uploaded Moodle report + survey).
window.TLC_CONFIG = {
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",
  STORAGE_BUCKET: "tlc-files",
  ORG: "Ajman University",
  UNIT: "Teaching and Learning Center",
  LOGO_URL: "assets/au-logo-primary.png",
  // Moodle courses are mapped to your 7 programme modules by the first matching rule (editable).
  // Each rule tests "category | full name | short name". Anything unmatched -> Other Internal Training.
  PROGRAM_RULES: [
    ["AU LIFT",                /au\s*lift/i],
    ["Gemini Academy",         /gemini/i],
    ["Gulf Fellowship Network",/fellowship|fhea/i],
    ["Moodle Certification",   /moodle|\bemc\b|\bemc\d|h5p|5-phase/i],
    ["AI Certification",       /\bai\b|\bai[-_ ]|dec certificate|notebook ?lm|claude|prompt/i],
    ["Other Internal Training",/self-paced|futurelearn|information session|professional development 2026/i],
    ["Teaching at AU",         /pedagog|assessment|learning design|inclusive|reflective|teaching|nearpod|research/i]
  ],
  // Names that are organisations (counted as providers, not as individual facilitators)
  ORGANISATIONS: ["futurelearn","digital education council"],
  IGNORE_PRESENTERS: ["various"]
};
