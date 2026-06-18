import { z } from "zod";

const stringArray = z.array(z.string().trim().min(1)).default([]);
const shortText = z.string().trim().max(500);
const longText = z.string().trim().max(4000);

export const BusinessContextSchema = z.object({
  businessName: z.string().trim().optional(),
  industry: z.string().trim().optional(),
  countryOrMarket: z.string().trim().optional(),
  preferredLanguage: z.string().trim().optional(),
  businessModel: z.string().trim().optional(),
  productsOrServices: stringArray,
  targetCustomers: stringArray,
  customerPainPoints: stringArray,
  pricingModel: z.string().trim().optional(),
  salesChannels: stringArray,
  marketingChannels: stringArray,
  competitors: stringArray,
  goals: stringArray,
  bottlenecks: stringArray,
  constraints: stringArray,
  brandVoice: z.string().trim().optional(),
  avoid: stringArray,
  strengths: stringArray,
  weaknesses: stringArray,
  missingInfo: stringArray,
  summary: z.string().trim().min(1)
});

export const OnboardingAnswersSchema = z
  .object({
    businessName: shortText.min(1, "Business name is required."),
    industry: shortText.min(1, "Industry is required."),
    countryOrMarket: shortText.min(1, "Country or market is required."),
    preferredLanguage: shortText.min(1, "Preferred language is required."),
    offer: longText.min(1, "Offer is required."),
    mainProductOrService: shortText.min(1, "Main product or service is required."),
    pricingModel: longText.default(""),
    targetCustomers: longText.min(1, "Target customers are required."),
    customerPainPoints: longText.default(""),
    salesChannels: longText.default(""),
    marketingChannels: longText.default(""),
    goals: longText.min(1, "Top goals are required."),
    bottlenecks: longText.min(1, "Top bottlenecks are required."),
    constraints: longText.default(""),
    competitors: longText.default(""),
    brandVoice: longText.default(""),
    avoid: longText.default("")
  })
  .strict();

export const WeeklyPlanSchema = z.object({
  summary: z.string().trim().min(1),
  priorities: z.array(
    z.object({
      title: z.string().trim().min(1),
      why: z.string().trim().min(1),
      expectedImpact: z.enum(["low", "medium", "high"])
    })
  ),
  tasks: z.array(
    z.object({
      title: z.string().trim().min(1),
      description: z.string().trim().min(1),
      category: z.enum([
        "sales",
        "marketing",
        "operations",
        "finance",
        "product",
        "strategy"
      ]),
      estimatedTime: z.string().trim().min(1),
      difficulty: z.enum(["easy", "medium", "hard"])
    })
  ),
  experiments: z.array(
    z.object({
      title: z.string().trim().min(1),
      hypothesis: z.string().trim().min(1),
      howToRun: z.string().trim().min(1),
      successMetric: z.string().trim().min(1)
    })
  ),
  risks: stringArray
});

export const WeeklyPlanArtifactSchema = WeeklyPlanSchema.extend({
  markdown: z.string().trim().min(1)
});

export const ProviderTextTestSchema = z.object({
  text: z.string().trim().min(1)
});

export type BusinessContext = z.infer<typeof BusinessContextSchema>;
export type OnboardingAnswers = z.infer<typeof OnboardingAnswersSchema>;
export type WeeklyPlan = z.infer<typeof WeeklyPlanSchema>;
export type WeeklyPlanArtifact = z.infer<typeof WeeklyPlanArtifactSchema>;
