import type { Division } from "./divisionCms";
import { siteTitleDomain } from "../lib/siteOrigin";

export function divisionSiteTitle(division: Division) {
  return `${division.name} | ${siteTitleDomain}`;
}

export function divisionSearchDescription(division: Division) {
  const area = /bekasi/i.test(division.area) || !/bekasi/i.test(division.address) ? division.area : `${division.area}, Bekasi`;
  return `${division.name}${area ? ` di ${area}` : ""}. ${division.intro}`;
}

const serviceHeadings: Partial<Record<Division["slug"], string>> = {
  "laser-cutting": "Jasa laser cutting dan bending plat",
  "fabrikasi-erection": "Jasa fabrikasi baja dan erection",
};

export function divisionServiceHeading(division: Division) {
  return serviceHeadings[division.slug] || "Layanan yang membantu pekerjaan Anda.";
}
