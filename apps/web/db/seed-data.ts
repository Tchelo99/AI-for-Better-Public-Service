/**
 * Demo seed data (FR-29). EVERYTHING HERE IS FICTIONAL: people, companies, addresses.
 * Never replace with real people's names or details.
 *
 * Law references (FR-30): article numbers and texts below are NOT yet verified against
 * the official text on joradp.dz. They are marked `verified: false` (shown "à vérifier")
 * and their excerpts are placeholders until the Corpus workstream copies the exact
 * wording from the Journal officiel. Never flip `verified` to true without that check.
 */
import type { BriefRecord, Citation, Professional } from "@/lib/brief";
import { DEMO_ACCOUNTS } from "@/lib/demo-accounts";

const PLACEHOLDER_EXCERPT =
  "[Extrait à copier depuis le texte officiel publié au Journal officiel (joradp.dz).]";
const JORADP = "https://www.joradp.dz/HFR/Index.htm";

// Loi n° 90-11 du 21 avril 1990 relative aux relations de travail (as amended).
function law9011(article: string, confidence: Citation["confidence"] = "medium"): Citation {
  return {
    id: `loi-90-11-art-${article}`,
    textName: "Loi relative aux relations de travail",
    textRef: "Loi n° 90-11",
    article,
    excerpt: PLACEHOLDER_EXCERPT,
    textDate: "1990-04-21",
    url: JORADP,
    confidence,
    verified: false,
  };
}

const CONSENT_SCOPE =
  "Partage du brief et des documents joints avec le professionnel choisi.";

export const seedProfessionals: Professional[] = [
  {
    id: DEMO_ACCOUNTS.lawyer.id,
    name: `${DEMO_ACCOUNTS.lawyer.firstName} ${DEMO_ACCOUNTS.lawyer.lastName}`,
    profession: "lawyer",
    specialties: ["droit du travail", "contentieux social"],
    wilaya: DEMO_ACCOUNTS.lawyer.wilaya,
    verified: false,
    fictional: true,
  },
  {
    id: DEMO_ACCOUNTS.notary.id,
    name: `${DEMO_ACCOUNTS.notary.firstName} ${DEMO_ACCOUNTS.notary.lastName}`,
    profession: "notary",
    specialties: ["ventes immobilières", "successions"],
    wilaya: DEMO_ACCOUNTS.notary.wilaya,
    verified: false,
    fictional: true,
  },
];

export const seedBriefs: BriefRecord[] = [
  // 1. Yasmine: dismissal without notice after six years (demo story).
  {
    id: "brief-yasmine-licenciement",
    professionalId: DEMO_ACCOUNTS.lawyer.id,
    clientFirstName: "Yasmine",
    wilaya: "Blida",
    summary: "Licenciement sans préavis ni écrit après six ans d'ancienneté.",
    receivedAt: "2026-12-10T09:42:00+01:00",
    status: "new",
    consent: { givenAt: "2026-12-10T09:40:00+01:00", scope: CONSENT_SCOPE },
    content: {
      kind: "lawyer",
      caseType: "Licenciement abusif",
      facts:
        "Yasmine, 29 ans, est employée administrative en CDI depuis six ans dans une entreprise privée de distribution à Blida. Le 2 décembre 2026, son responsable lui a annoncé oralement la fin de son contrat, avec effet immédiat. Aucun entretien préalable n'a eu lieu et aucune décision écrite ne lui a été remise. Le lendemain, l'accès au site lui a été refusé. Son salaire de novembre ne lui a pas été versé.",
      timeline: [
        { date: "2020-11-01", event: "Embauche en CDI comme employée administrative." },
        { date: "2026-11-28", event: "Désaccord avec son responsable sur un changement d'horaires." },
        { date: "2026-12-02", event: "Annonce orale du licenciement, avec effet immédiat." },
        { date: "2026-12-03", event: "Accès au site refusé ; SMS du responsable confirmant la fin du contrat." },
        { date: "2026-12-10", event: "Partage du brief avec un avocat, avec son consentement." },
      ],
      parties: [
        { name: "Yasmine B.", role: "salariée" },
        { name: "SARL Exemple Distribution (fictive)", role: "employeur" },
      ],
      clientRequest:
        "Contester le licenciement, obtenir sa réintégration ou une indemnisation, et le paiement du salaire de novembre 2026.",
      documents: [
        { id: "doc-y-1", name: "Contrat de travail (CDI)", type: "contrat", receivedAt: "2026-12-10" },
        { id: "doc-y-2", name: "Fiches de paie août à octobre 2026", type: "fiche_de_paie", receivedAt: "2026-12-10" },
        { id: "doc-y-3", name: "Capture du SMS du 3 décembre 2026", type: "capture", receivedAt: "2026-12-10" },
      ],
      citedArticles: [law9011("73"), law9011("73-2"), law9011("73-3"), law9011("73-4")],
      openQuestions: [
        "Une décision de licenciement écrite a-t-elle été remise depuis ?",
        "Une procédure disciplinaire ou un entretien préalable a-t-il eu lieu ?",
        "Le règlement intérieur ou la convention collective prévoit-il un préavis ?",
        "L'inspection du travail a-t-elle déjà été saisie ?",
      ],
    },
  },

  // 2. Unpaid wages. Deliberately has NO cited article: shows the sourced-or-silent
  // refusal on the draft screen (AC-5).
  {
    id: "brief-karim-salaires",
    professionalId: DEMO_ACCOUNTS.lawyer.id,
    clientFirstName: "Karim",
    wilaya: "Blida",
    summary: "Trois mois de salaire impayés par l'employeur.",
    receivedAt: "2026-12-09T16:05:00+01:00",
    status: "new",
    consent: { givenAt: "2026-12-09T16:01:00+01:00", scope: CONSENT_SCOPE },
    content: {
      kind: "lawyer",
      caseType: "Salaires impayés",
      facts:
        "Karim est conducteur d'engins dans une entreprise de bâtiment à Blida depuis 2023. Ses salaires de septembre, octobre et novembre 2026 n'ont pas été versés. L'employeur invoque des difficultés de trésorerie et promet un paiement sans date.",
      timeline: [
        { date: "2023-03-15", event: "Embauche comme conducteur d'engins." },
        { date: "2026-10-05", event: "Premier retard de paiement (salaire de septembre)." },
        { date: "2026-12-05", event: "Troisième mois sans salaire." },
      ],
      parties: [
        { name: "Karim M.", role: "salarié" },
        { name: "EURL Exemple Bâtiment (fictive)", role: "employeur" },
      ],
      clientRequest: "Obtenir le paiement des trois mois de salaire dus.",
      documents: [
        { id: "doc-k-1", name: "Contrat de travail", type: "contrat", receivedAt: "2026-12-09" },
        { id: "doc-k-2", name: "Relevés bancaires sept. à nov. 2026", type: "releve_bancaire", receivedAt: "2026-12-09" },
      ],
      citedArticles: [],
      openQuestions: [
        "D'autres salariés sont-ils dans la même situation ?",
        "Une réclamation écrite a-t-elle déjà été adressée à l'employeur ?",
      ],
    },
  },

  // 3. Apartment purchase (notary bonus screen): two documents missing.
  {
    id: "brief-nadia-appartement",
    professionalId: DEMO_ACCOUNTS.notary.id,
    clientFirstName: "Nadia",
    wilaya: "Alger",
    summary: "Achat d'un appartement F3 : deux pièces encore manquantes.",
    receivedAt: "2026-12-10T11:20:00+01:00",
    status: "new",
    consent: { givenAt: "2026-12-10T11:18:00+01:00", scope: CONSENT_SCOPE },
    content: {
      kind: "notary",
      deedType: "apartment_sale",
      parties: [
        { name: "Nadia K.", role: "acquéreuse" },
        { name: "Omar S.", role: "vendeur" },
      ],
      asset: "Appartement F3 de 78 m², 3e étage d'un immeuble collectif, Alger (adresse fictive).",
      operation: "Vente immobilière par acte authentique, prix convenu entre les parties.",
      documentsInHand: [
        { id: "doc-n-1", name: "Carte d'identité de l'acquéreuse", type: "buyer_id", receivedAt: "2026-12-10" },
        { id: "doc-n-2", name: "Carte d'identité du vendeur", type: "seller_id", receivedAt: "2026-12-10" },
        { id: "doc-n-3", name: "Acte de propriété du vendeur", type: "title_deed", receivedAt: "2026-12-10" },
        { id: "doc-n-4", name: "Règlement de copropriété", type: "co_ownership_rules", receivedAt: "2026-12-10" },
        { id: "doc-n-5", name: "Extraits de naissance des parties", type: "civil_status_records", receivedAt: "2026-12-10" },
      ],
      documentsMissing: ["negative_mortgage_certificate", "property_tax_certificate"],
      citedArticles: [
        {
          id: "code-civil-art-324-bis-1",
          textName: "Code civil",
          textRef: "Ordonnance n° 75-58",
          article: "324 bis 1",
          excerpt: PLACEHOLDER_EXCERPT,
          textDate: "1975-09-26",
          url: JORADP,
          confidence: "medium",
          verified: false,
        },
      ],
    },
  },

  // 4. Inheritance of a house: already accepted (a case exists).
  {
    id: "brief-rachid-succession",
    professionalId: DEMO_ACCOUNTS.notary.id,
    clientFirstName: "Rachid",
    wilaya: "Alger",
    summary: "Succession d'une maison familiale entre quatre héritiers.",
    receivedAt: "2026-12-06T10:00:00+01:00",
    status: "accepted",
    consent: { givenAt: "2026-12-06T09:57:00+01:00", scope: CONSENT_SCOPE },
    content: {
      kind: "notary",
      deedType: "inheritance",
      parties: [
        { name: "Rachid T.", role: "héritier" },
        { name: "Amina T.", role: "héritière" },
        { name: "Sofiane T.", role: "héritier" },
        { name: "Leila T.", role: "héritière" },
      ],
      asset: "Maison individuelle R+1, Alger (adresse fictive).",
      operation: "Constatation de la dévolution successorale et attestation de transmission du bien.",
      documentsInHand: [
        { id: "doc-r-1", name: "Acte de décès", type: "death_certificate", receivedAt: "2026-12-06" },
        { id: "doc-r-2", name: "Fiche familiale d'état civil", type: "family_records", receivedAt: "2026-12-06" },
        { id: "doc-r-3", name: "Pièces d'identité des héritiers", type: "heirs_ids", receivedAt: "2026-12-06" },
      ],
      documentsMissing: ["heirs_birth_certificates", "title_deed", "property_tax_certificate"],
      citedArticles: [
        {
          id: "code-famille-art-126",
          textName: "Code de la famille",
          textRef: "Loi n° 84-11",
          article: "126",
          excerpt: PLACEHOLDER_EXCERPT,
          textDate: "1984-06-09",
          url: JORADP,
          confidence: "medium",
          verified: false,
        },
      ],
    },
  },
];

/** Cases for briefs seeded as accepted. */
export const seedCases = [
  {
    id: "case-rachid-succession",
    briefId: "brief-rachid-succession",
    professionalId: DEMO_ACCOUNTS.notary.id,
    acceptedAt: "2026-12-06T14:30:00+01:00",
    status: "open" as const,
  },
];
