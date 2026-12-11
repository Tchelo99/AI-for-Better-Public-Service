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
    switcherLabel: "Changer de compte de démonstration",
    switcherTitle: "Compte de démonstration",
    demoNote: "Profils fictifs, pour la démonstration.",
  },
  deedTypes: {
    apartment_sale: "Vente d'appartement",
    inheritance: "Succession",
  },
  home: {
    greeting: (lastName: string) => `Bonjour, Maître ${lastName}`,
    newBriefs: (n: number) =>
      n === 0
        ? "Aucune nouvelle demande"
        : n === 1
          ? "1 nouvelle demande"
          : `${n} nouvelles demandes`,
    see: "voir",
    composerPlaceholder: "Posez une question juridique…",
    composerSoon: "Assistant juridique sourcé : bientôt disponible.",
    addDocuments: "Documents",
    playbooks: "Playbooks",
    send: "Envoyer",
    chips: {
      seeInbox: "Voir les demandes",
      draftNotice: "Rédiger une mise en demeure",
      summarizeCase: "Résumer le dossier",
      checkPieces: "Vérifier les pièces",
      findArticle: "Trouver un article",
    },
    soon: "bientôt",
  },
} as const;

export type Dictionary = typeof fr;
