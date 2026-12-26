// Informations de l'éditeur : à compléter avant la mise en ligne.
// Un champ laissé vide s'affiche « à compléter » dans les pages légales.
export const site = {
  name: "FacturePro",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://facturapro.com",
  contactEmail: "contact@facturapro.com",
  legalName: "", // raison sociale ou nom de l'entrepreneur
  legalForm: "", // SARL, Établissement, etc.
  address: "",
  phone: "",
  rccm: "",
  ifu: "",
  publisherName: "", // directeur de la publication
  backendHost: "", // nom et adresse de l'hébergeur de l'API et de la base de données
  legalUpdatedAt: "26 décembre 2026",
}

export const orTodo = (value: string) => value || "à compléter"
