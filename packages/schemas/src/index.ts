import { z } from "zod";

export const SCHEMA_VERSION = "2.0" as const;

export const TargetLanguageSchema = z.enum(["vi", "ja", "zh", "ko", "fr", "de"]);
export type TargetLanguage = z.infer<typeof TargetLanguageSchema>;

export const DomainSchema = z.enum([
  "tech",
  "medical",
  "legal",
  "finance",
  "engineering",
]);
export type Domain = z.infer<typeof DomainSchema>;

export const DomainScopeSchema = z.enum([
  "all",
  "tech",
  "medical",
  "legal",
  "finance",
  "engineering",
]);
export type DomainScope = z.infer<typeof DomainScopeSchema>;

export const AiProviderSchema = z.enum([
  "openai",
  "anthropic",
  "gemini",
  "openrouter",
  "custom",
]);
export type AiProvider = z.infer<typeof AiProviderSchema>;

export const AiByokConfigSchema = z
  .object({
    enabled: z.boolean(),
    provider: AiProviderSchema,
    model: z.string().min(1),
    apiKeyMasked: z.string().optional(),
    baseUrl: z.string().url(),
    temperature: z.number().min(0).max(1),
    autoExplain: z.boolean(),
    promptPreset: z.enum(["deep", "pitfall", "concise"]),
    customPrompt: z.string(),
  })
  .strict();
export type AiByokConfig = z.infer<typeof AiByokConfigSchema>;

export const SystemConfigExportV2Schema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  app: z.literal("vedict"),
  appearance: z.object({
    theme: z.enum(["light", "dark"]),
    readingSize: z.string(),
    readingFamily: z.enum(["serif", "sans"]),
    displayMode: z.enum(["bilingual", "en-first", "vi-first"]),
  }),
  localization: z.object({
    uiLanguage: z.string(),
    sourceLanguage: z.literal("en"),
    defaultTargetLanguage: TargetLanguageSchema,
    activeTargetLanguage: TargetLanguageSchema,
    supportedTargetLanguages: z.array(TargetLanguageSchema).optional(),
  }),
  scope: z.object({
    defaultDomain: DomainScopeSchema,
    activeDomain: DomainScopeSchema,
    inheritSettingsScope: z.boolean(),
    isTemporarilyOverridden: z.boolean().optional(),
  }),
  aiByok: AiByokConfigSchema,
});
export type SystemConfigExportV2 = z.infer<typeof SystemConfigExportV2Schema>;

export const ContributionRecordV2Schema = z.object({
  id: z.string(),
  type: z.enum(["new_term", "translation_edit"]),
  targetTermId: z.string().nullable().optional(),
  status: z.enum(["pending", "approved", "rejected"]),
  word: z.string().min(1),
  ipa: z.string().optional(),
  sourceLang: z.literal("en"),
  targetLang: TargetLanguageSchema,
  domain: DomainSchema,
  proposedMeaning: z.string().min(1),
  definition: z.string().min(1),
  example: z.string().optional(),
  standard: z.string().optional(),
  author: z.string(),
  likes: z.number().int().min(0).optional(),
  reviewNote: z.string().optional(),
  mergedTermId: z.string().nullable().optional(),
});
export type ContributionRecordV2 = z.infer<typeof ContributionRecordV2Schema>;

export function parseSystemConfigExportV2(input: unknown): SystemConfigExportV2 {
  return SystemConfigExportV2Schema.parse(input);
}

export function parseContributionRecordV2(input: unknown): ContributionRecordV2 {
  return ContributionRecordV2Schema.parse(input);
}
