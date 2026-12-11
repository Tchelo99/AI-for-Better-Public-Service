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
  professions: {
    lawyer: "Avocat",
    notary: "Notaire",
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
  inbox: {
    title: "Demandes",
    subtitle: "Briefs transmis par vos futurs clients, avec leur consentement.",
    tabsLabel: "Filtrer les demandes",
    tabs: {
      new: "Nouvelles",
      accepted: "Acceptées",
      declined: "Refusées",
    },
    listLabel: "Liste des demandes",
    empty: {
      new: "Aucune nouvelle demande.",
      accepted: "Aucune demande acceptée.",
      declined: "Aucune demande refusée.",
    },
    selectHint: "Sélectionnez une demande pour voir le brief.",
    consent: "Consentement ✓",
    consentGivenAt: (date: string) => `Consentement donné le ${date}`,
    receivedAt: (date: string) => `Reçue le ${date}`,
    status: {
      new: "Nouvelle",
      accepted: "Acceptée",
      declined: "Refusée",
    },
    preview: {
      label: "Aperçu du brief",
      client: "Client",
      facts: "Faits",
      clientRequest: "Demande du client",
      asset: "Bien",
      operation: "Opération",
      documents: (n: number) => (n === 1 ? "1 document joint" : `${n} documents joints`),
      citedArticles: (n: number) =>
        n === 0 ? "Aucun article cité" : n === 1 ? "1 article cité" : `${n} articles cités`,
      missingDocuments: (n: number) =>
        n === 0 ? "Aucune pièce manquante" : n === 1 ? "1 pièce manquante" : `${n} pièces manquantes`,
      openQuestions: (n: number) =>
        n === 1 ? "1 question ouverte" : `${n} questions ouvertes`,
      openCase: "Ouvrir le dossier",
    },
    accept: "Accepter",
    decline: "Refuser",
    pending: "En cours…",
    declinedBecause: "Motif du refus :",
    declineReasons: {
      out_of_scope: "Hors spécialité",
      unavailable: "Indisponible",
      other: "Autre",
    },
    declineDialog: {
      title: "Refuser la demande",
      description: "La demande quittera vos nouvelles demandes. Le motif reste visible dans « Refusées ».",
      reasonLabel: "Motif du refus",
      noteOptional: "Précision (facultatif)",
      noteRequired: "Précisez le motif",
      cancel: "Annuler",
      confirm: "Refuser la demande",
    },
    errors: {
      not_found: "Demande introuvable.",
      not_new: "Cette demande a déjà été traitée.",
      invalid_reason: "Indiquez un motif de refus.",
    },
  },
} as const;

export type Dictionary = typeof fr;
