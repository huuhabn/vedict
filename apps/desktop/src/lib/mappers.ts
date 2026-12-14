import type { TermListItem } from "@vedict/ui";
import type { SearchHit } from "./api";
import { domainLabel } from "./labels";

export function mapHitToTermItem(hit: SearchHit): TermListItem {
  return {
    id: hit.term.id,
    headword: hit.term.headword,
    meaning: hit.translation.meaning,
    definition: hit.translation.definition,
    targetLang: hit.translation.targetLang,
    domain: domainLabel(hit.term.domain),
    domainCode: hit.term.domain,
    ipa: hit.term.ipa,
    standard: hit.term.standard,
    example: hit.translation.example,
  };
}
