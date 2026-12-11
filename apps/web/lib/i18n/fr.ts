/**
 * French UI strings. Every user-visible string lives here so Arabic (RTL) can be added
 * later as a sibling dictionary with the same shape.
 */
export const fr = {
  app: {
    description: "Information juridique sourcée pour avocats et notaires.",
    disclaimer: "Information juridique sourcée, pas un conseil juridique.",
    skipToContent: "Aller au contenu",
    notFound: {
      title: "Page introuvable",
      text: "Cette page n'existe pas ou n'est plus disponible.",
      home: "Retour à l'accueil",
    },
    error: {
      title: "Une erreur est survenue",
      text: "La page n'a pas pu s'afficher. Vos modifications enregistrées sont conservées.",
      retry: "Réessayer",
      home: "Retour à l'accueil",
    },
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
  /** Labels for lawyer document types; notary types come from the checklists. */
  documentTypes: {
    contrat: "Contrat",
    fiche_de_paie: "Fiche de paie",
    capture: "Capture d'écran",
    releve_bancaire: "Relevé bancaire",
  } as Record<string, string>,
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
    chipSoon: "Bientôt disponible. Pour l'instant : ouvrez un dossier depuis les demandes.",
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
  cases: {
    title: "Dossiers",
    subtitle: "Demandes acceptées, prêtes à traiter.",
    listLabel: "Liste des dossiers",
    empty: "Aucun dossier pour l'instant. Acceptez une demande pour ouvrir un dossier.",
    seeInbox: "Voir les demandes",
    back: "Dossiers",
    acceptedAt: (date: string) => `Accepté le ${date}`,
    receivedAt: (date: string) => `Reçu le ${date}`,
    status: { open: "En cours" },
    notFound: "Dossier introuvable.",
    tabsLabel: "Sections du dossier",
    tabs: {
      brief: "Brief",
      documents: "Documents",
      articles: "Articles cités",
      pieces: "Pièces",
      draft: "Rédaction",
    },
    summary: {
      label: "Résumé du dossier",
      wilaya: "Wilaya",
      type: "Type",
      received: "Brief reçu",
      consent: "Consentement",
    },
    brief: {
      facts: "Faits",
      timeline: "Chronologie",
      noTimeline: "Aucune date transmise.",
      parties: "Parties",
      clientRequest: "Ce que veut le client",
      openQuestions: "Questions à clarifier",
      noOpenQuestions: "Aucune question ouverte.",
      asset: "Bien",
      operation: "Opération",
    },
    documents: {
      title: "Documents transmis par le client",
      empty: "Aucun document transmis.",
      name: "Document",
      type: "Type",
      receivedAt: "Reçu le",
      previewSoon: "Aperçu des fichiers : bientôt. Seules les informations du document sont affichées.",
    },
    articles: {
      title: "Articles cités dans le brief",
      intro: "Textes officiels sur lesquels repose le brief. Le projet de rédaction ne cite que ces articles.",
      empty: "Aucun article cité dans ce brief. Le projet de rédaction ne pourra citer aucun texte : vérifiez les sources avant d'agir.",
      article: (n: string) => `Article ${n}`,
      textDate: (date: string) => `Texte du ${date}`,
      source: "Source officielle",
      opensInNewTab: "(nouvel onglet)",
      confidence: {
        high: "Confiance haute",
        medium: "Confiance moyenne",
        low: "Confiance faible",
      },
      unverified: "À vérifier",
      unverifiedHint: "Extrait pas encore vérifié sur le texte officiel. Consultez la source avant de vous y fier.",
      verified: "Vérifié",
    },
    pieces: {
      title: (deed: string) => `Pièces du dossier · ${deed}`,
      count: (received: number, total: number) => `${received} / ${total} pièces reçues`,
      received: "Reçue",
      missing: "Manquante",
      receivedOn: (name: string, date: string) => `${name}, reçue le ${date}`,
      missingHint: "À demander au client avant le rendez-vous.",
      missingSummary: (n: number) =>
        n === 0
          ? "Toutes les pièces sont réunies."
          : n === 1
            ? "1 pièce manquante à demander au client."
            : `${n} pièces manquantes à demander au client.`,
      listLabel: "Liste des pièces",
    },
    draft: {
      title: "Rédaction",
      description: "Premier projet de mise en demeure, construit à partir du brief et de ses seuls articles cités. À relire et valider.",
      cta: "Rédiger une mise en demeure",
      open: "Ouvrir le projet",
      existing: (updated: string) => `Un projet existe, modifié le ${updated}.`,
      errors: {
        no_sources: "Aucun article source dans ce brief : rédaction impossible.",
        not_configured: "Le service de rédaction n'est pas configuré sur ce serveur.",
        refused: "La demande de rédaction a été refusée par le modèle.",
        invalid_output:
          "Le projet généré citait des sources ou des valeurs absentes du brief. Il a été écarté ; réessayez.",
        api_error: "Le service de rédaction est indisponible. Réessayez dans un instant.",
        not_found: "Dossier introuvable.",
      },
      heading: "Mise en demeure",
      back: "Retour au dossier",
      banner: "Projet généré par IA à partir du brief. À relire et valider par l'avocat.",
      placeholderHint: "Les valeurs absentes du brief apparaissent comme [à compléter].",
      emptyTitle: "Aucun projet pour ce dossier",
      noSourcesTitle: "Rédaction impossible",
      generating: "Rédaction en cours à partir du brief et de ses articles cités…",
      generatingHint: "Moins de 30 secondes en général.",
      meta: (created: string, updated: string) =>
        created === updated ? `Généré le ${created}` : `Généré le ${created} · modifié le ${updated}`,
      titleLabel: "Titre du projet",
      editorLabel: "Texte de la mise en demeure",
      toolbar: {
        label: "Mise en forme",
        bold: "Gras",
        italic: "Italique",
        heading: "Titre de section",
        bulletList: "Liste à puces",
        orderedList: "Liste numérotée",
      },
      regenerate: "Régénérer",
      exportPdf: "Exporter PDF",
      references: "Références",
      referenceLine: (textRef: string, article: string, textName: string, date: string) =>
        `${textRef}, art. ${article} (${textName}, ${date})`,
      regenerateDialog: {
        title: "Régénérer le projet ?",
        description:
          "Le projet actuel et vos modifications seront remplacés par un nouveau projet construit à partir du brief.",
        confirm: "Régénérer",
        cancel: "Annuler",
      },
      save: {
        saving: "Enregistrement…",
        saved: (time: string) => `Enregistré · ${time}`,
        error: "Échec de l'enregistrement. Nouvel essai à la prochaine modification.",
        stale: "Ce projet a été remplacé entre-temps. Rechargez la page.",
      },
      confidence: {
        hint: "Niveau le plus faible parmi les articles cités dans le projet.",
      },
      sources: {
        title: "Sources du projet",
        empty: "Aucune citation dans le projet.",
        open: (marker: string) => `Voir l'article cité ${marker}`,
      },
      panel: {
        title: (marker: string) => `Article cité ${marker}`,
        close: "Fermer le panneau",
        missing: "Article introuvable dans le brief.",
      },
    },
  },
} as const;

export type Dictionary = typeof fr;
