export const companyEmail = "info@mahamerubaja.com";

const divisionEmails: Readonly<Partial<Record<string, string>>> = {
  "retail-tambun": "retail.tambun@mahamerubaja.com",
  "retail-cibitung": "garuda.marginal.baja@mahamerubaja.com",
  "trading-proyek": "distributor.mbi@mahamerubaja.com",
  "laser-cutting": "laser.cutting@mahamerubaja.com",
  "fabrikasi-erection": "fabrikasi.erection@mahamerubaja.com",
};

export function divisionEmail(slug: string) {
  return Object.hasOwn(divisionEmails, slug) ? divisionEmails[slug] : undefined;
}
