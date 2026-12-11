/**
 * French UI strings. Every user-visible string lives here so Arabic (RTL) can be added
 * later as a sibling dictionary with the same shape.
 */
export const fr = {
  app: {
    description: "Information juridique sourcée pour avocats et notaires.",
    disclaimer: "Information juridique sourcée, pas un conseil juridique.",
  },
  nav: {
    label: "Navigation principale",
    inbox: "Demandes",
    inboxNewCount: (n: number) =>
      n === 1 ? "1 nouvelle demande" : `${n} nouvelles demandes`,
    cases: "Dossiers",
    assistant: "Assistant",
    playbooks: "Playbooks",
    pieces: "Pièces",
    officialTexts: "Textes officiels",
    soon: "bientôt",
    recentCases: "Dossiers récents",
    noRecentCases: "Aucun dossier pour l'instant.",
    toggleRecentCases: "Afficher ou masquer les dossiers récents",
  },
  user: {
    title: "Maître",
    plan: "Pro",
    roles: {
      lawyer: "Avocat",
      notary: "Notaire",
    },
  },
} as const;

export type Dictionary = typeof fr;
