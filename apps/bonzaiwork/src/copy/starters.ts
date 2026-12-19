/**
 * The words of the starters the person reads and picks (B1.10): a project's starter (its name and the instructions
 * it seeds) and the starter routines (name and prompt). Same rules as src/copy.ts. Reached as `copy.starters`.
 */
export const startersCopy = {
  projects: {
    offertes: {
      name: "Quotes",
      instructions: [
        "This project is about quotes and price proposals for clients.",
        "Write in a professional tone and address the reader informally. Name amounts excluding VAT and round to whole euros.",
        "Save each quote as its own Markdown file with the client name and date in the file name.",
      ].join("\n"),
    },
    klantenservice: {
      name: "Customer support",
      instructions: [
        "This project is about answers to customer questions and complaints.",
        "Write in a friendly, concise and concrete way. Say first what the customer gets, then what we need from the customer.",
        "Never promise a discount or compensation without my approval.",
      ].join("\n"),
    },
    marketing: {
      name: "Marketing",
      instructions: [
        "This project is about newsletters, social posts and campaigns.",
        "Write directly to the reader, actively and without jargon. Keep posts under 280 characters unless I ask otherwise.",
        "Give two versions for every text: a short one and a longer one.",
      ].join("\n"),
    },
    financien: {
      name: "Finance",
      instructions: [
        "This project is about invoices, VAT returns and month-end closing.",
        "Use amounts in euros and always say whether an amount includes VAT or excludes VAT.",
        "Include the source (file and line) with every calculation, so I can check it.",
      ].join("\n"),
    },
  },
  routines: {
    week: {
      name: "Weekly overview",
      prompt: "Summarize what happened in this project this week: completed tasks, new files and open questions. End with the three things that need attention next week.",
    },
    files: {
      name: "Daily summary of new files",
      prompt: "Review the files added or changed since yesterday and summarize in one sentence per file what it contains and what needs to happen with it.",
    },
    closing: {
      name: "Prepare month-end close",
      prompt: "List this month's outstanding items, mark what is still missing and make a list of what the accountant needs.",
    },
  },
} as const;
