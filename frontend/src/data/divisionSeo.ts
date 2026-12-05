import type { Division } from "./divisionCms";
import { siteTitleDomain } from "../lib/siteOrigin";

export function divisionSiteTitle(division: Division) {
  return `${division.name} | ${siteTitleDomain}`;
}

export function divisionSearchDescription(division: Division) {
  const area = /bekasi/i.test(division.area) || !/bekasi/i.test(division.address) ? division.area : `${division.area}, Bekasi`;
  return `${division.name}${area ? ` di ${area}` : ""}. ${division.intro}`;
}
