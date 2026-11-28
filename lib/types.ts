export interface Employee {
  id: string;
  photoUrl: string;
  nomComplet: string;
  poste: string;
  profession: string;
  telephone: string;
  telephoneSecondaire?: string;
  email: string;
  emailSecondaire?: string;
  entreprise: string;
  statut?: string;
  adresse?: string;
  siteWeb?: string;
  bioCourte?: string;
}
