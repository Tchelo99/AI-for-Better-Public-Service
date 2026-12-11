/**
 * Playbooks (demo): one per case type, the way a professional would run a first
 * meeting. Fictional, indicative content, to be reviewed by a lawyer or notary.
 * Articles are corpus ids (lib/corpus.ts); checklists are lib/checklists deed types.
 */
import type { DeedType, Profession } from "@/lib/brief";

export type Playbook = {
  id: string;
  profession: Profession;
  title: string;
  summary: string;
  questions: string[];
  briefFields: string[];
  articleIds: string[];
  checklist?: DeedType;
  templates: string[];
};

export const PLAYBOOKS: Playbook[] = [
  {
    id: "licenciement-abusif",
    profession: "lawyer",
    title: "Licenciement abusif",
    summary: "Salarié licencié sans procédure ou sans faute grave établie.",
    questions: [
      "Depuis quand travaillez-vous pour cet employeur, et avec quel contrat ?",
      "Avez-vous reçu une décision écrite de licenciement ?",
      "Avez-vous été convoqué à un entretien préalable ?",
      "Quels salaires ou indemnités restent impayés ?",
    ],
    briefFields: ["Faits et chronologie", "Parties", "Demande du client", "Contrat et fiches de paie", "Articles cités"],
    articleIds: ["loi-90-11-art-73", "loi-90-11-art-73-2", "loi-90-11-art-73-3", "loi-90-11-art-73-4"],
    templates: ["Mise en demeure à l'employeur", "Saisine de l'inspection du travail"],
  },
  {
    id: "salaires-impayes",
    profession: "lawyer",
    title: "Salaires impayés",
    summary: "Salaires non versés pendant un ou plusieurs mois.",
    questions: [
      "Quels mois de salaire n'ont pas été versés ?",
      "Avez-vous des relevés bancaires ou des fiches de paie ?",
      "L'employeur a-t-il donné une raison par écrit ?",
    ],
    briefFields: ["Faits et chronologie", "Montants dus", "Relevés bancaires", "Demande du client"],
    articleIds: [],
    templates: ["Mise en demeure de payer"],
  },
  {
    id: "vente-appartement",
    profession: "notary",
    title: "Vente d'appartement",
    summary: "Achat ou vente d'un appartement en copropriété.",
    questions: [
      "Le vendeur détient-il un acte de propriété publié ?",
      "Le bien est-il grevé d'une hypothèque ?",
      "Le prix et les modalités de paiement sont-ils fixés ?",
    ],
    briefFields: ["Parties", "Bien", "Opération", "Pièces reçues", "Pièces manquantes"],
    articleIds: ["code-civil-art-324-bis-1"],
    checklist: "apartment_sale",
    templates: ["Promesse de vente", "Acte de vente"],
  },
  {
    id: "succession",
    profession: "notary",
    title: "Succession",
    summary: "Règlement d'une succession et partage entre héritiers.",
    questions: [
      "Qui sont les héritiers, et sont-ils tous d'accord ?",
      "Quels biens composent la succession ?",
      "Existe-t-il un testament ?",
    ],
    briefFields: ["Défunt et héritiers", "Biens", "Pièces d'état civil", "Pièces manquantes"],
    articleIds: ["code-famille-art-126"],
    checklist: "inheritance",
    templates: ["Acte de notoriété (frédha)"],
  },
];
