"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Save, Sparkles, X } from "lucide-react";

import type { BusinessContext } from "@/lib/ai/schemas";

type TextFieldName =
  | "businessName"
  | "industry"
  | "countryOrMarket"
  | "preferredLanguage"
  | "businessModel"
  | "pricingModel"
  | "brandVoice"
  | "summary";

type ArrayFieldName =
  | "productsOrServices"
  | "targetCustomers"
  | "customerPainPoints"
  | "salesChannels"
  | "marketingChannels"
  | "competitors"
  | "goals"
  | "bottlenecks"
  | "constraints"
  | "avoid"
  | "strengths"
  | "weaknesses"
  | "missingInfo";

type FormValues = Record<TextFieldName, string> & Record<ArrayFieldName, string>;
type FieldErrors = Partial<Record<keyof BusinessContext, string[]>>;

const textFields: Array<{
  name: TextFieldName;
  label: string;
  placeholder: string;
  multiline?: boolean;
  required?: boolean;
}> = [
  {
    name: "businessName",
    label: "Business name",
    placeholder: "Business name"
  },
  {
    name: "industry",
    label: "Industry",
    placeholder: "Industry"
  },
  {
    name: "countryOrMarket",
    label: "Country / market",
    placeholder: "Country or market"
  },
  {
    name: "preferredLanguage",
    label: "Preferred language",
    placeholder: "English"
  },
  {
    name: "businessModel",
    label: "Business model",
    placeholder: "Subscription, services, marketplace, ecommerce..."
  },
  {
    name: "pricingModel",
    label: "Pricing model",
    placeholder: "Pricing details"
  },
  {
    name: "brandVoice",
    label: "Brand voice",
    placeholder: "Direct, warm, premium, practical...",
    multiline: true
  },
  {
    name: "summary",
    label: "Summary",
    placeholder: "A concise summary of the business context.",
    multiline: true,
    required: true
  }
];

const arrayFields: Array<{
  name: ArrayFieldName;
  label: string;
  placeholder: string;
}> = [
  {
    name: "productsOrServices",
    label: "Products / services",
    placeholder: "One product or service per line"
  },
  {
    name: "targetCustomers",
    label: "Target customers",
    placeholder: "One customer segment per line"
  },
  {
    name: "customerPainPoints",
    label: "Customer pain points",
    placeholder: "One pain point per line"
  },
  {
    name: "salesChannels",
    label: "Sales channels",
    placeholder: "One sales channel per line"
  },
  {
    name: "marketingChannels",
    label: "Marketing channels",
    placeholder: "One marketing channel per line"
  },
  {
    name: "competitors",
    label: "Competitors",
    placeholder: "One competitor or alternative per line"
  },
  {
    name: "goals",
    label: "Goals",
    placeholder: "One goal per line"
  },
  {
    name: "bottlenecks",
    label: "Bottlenecks",
    placeholder: "One bottleneck per line"
  },
  {
    name: "constraints",
    label: "Constraints",
    placeholder: "One constraint per line"
  },
  {
    name: "avoid",
    label: "Things to avoid",
    placeholder: "One instruction per line"
  },
  {
    name: "strengths",
    label: "Strengths",
    placeholder: "One strength per line"
  },
  {
    name: "weaknesses",
    label: "Weaknesses",
    placeholder: "One weakness per line"
  },
  {
    name: "missingInfo",
    label: "Missing information",
    placeholder: "One missing detail per line"
  }
];

export function ContextForm({
  initialContext
}: {
  initialContext: BusinessContext;
}) {
  const router = useRouter();
  const [values, setValues] = useState<FormValues>(() =>
    formValuesFromContext(initialContext)
  );
  const [preview, setPreview] = useState<BusinessContext | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isImproving, setIsImproving] = useState(false);

  function updateValue(name: keyof FormValues, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
    setError("");
    setNotice("");
  }

  function buildContextFromForm(): BusinessContext | null {
    if (!values.summary.trim()) {
      setFieldErrors({ summary: ["Summary is required."] });
      setError("Please add a summary before saving.");
      return null;
    }

    return {
      businessName: optionalText(values.businessName),
      industry: optionalText(values.industry),
      countryOrMarket: optionalText(values.countryOrMarket),
      preferredLanguage: optionalText(values.preferredLanguage),
      businessModel: optionalText(values.businessModel),
      pricingModel: optionalText(values.pricingModel),
      brandVoice: optionalText(values.brandVoice),
      summary: values.summary.trim(),
      productsOrServices: parseList(values.productsOrServices),
      targetCustomers: parseList(values.targetCustomers),
      customerPainPoints: parseList(values.customerPainPoints),
      salesChannels: parseList(values.salesChannels),
      marketingChannels: parseList(values.marketingChannels),
      competitors: parseList(values.competitors),
      goals: parseList(values.goals),
      bottlenecks: parseList(values.bottlenecks),
      constraints: parseList(values.constraints),
      avoid: parseList(values.avoid),
      strengths: parseList(values.strengths),
      weaknesses: parseList(values.weaknesses),
      missingInfo: parseList(values.missingInfo)
    };
  }

  async function saveContext(context: BusinessContext | null = null) {
    const contextToSave = context ?? buildContextFromForm();

    if (!contextToSave) {
      return;
    }

    setIsSaving(true);
    setError("");
    setNotice("");
    setFieldErrors({});

    try {
      const response = await fetch("/api/business-context", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(contextToSave)
      });
      const payload = (await response.json()) as {
        error?: string;
        fieldErrors?: FieldErrors;
        businessContext?: { profile: BusinessContext };
      };

      if (!response.ok || !payload.businessContext) {
        setFieldErrors(payload.fieldErrors ?? {});
        setError(payload.error ?? "Could not save business context.");
        return;
      }

      setValues(formValuesFromContext(payload.businessContext.profile));
      setPreview(null);
      setNotice("Business context saved.");
      router.refresh();
    } catch {
      setError("Network error. Please try saving again.");
    } finally {
      setIsSaving(false);
    }
  }

  async function improveContext() {
    const contextToImprove = buildContextFromForm();

    if (!contextToImprove) {
      return;
    }

    setIsImproving(true);
    setError("");
    setNotice("");
    setPreview(null);
    setFieldErrors({});

    try {
      const response = await fetch("/api/business-context/improve", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(contextToImprove)
      });
      const payload = (await response.json()) as {
        error?: string;
        fieldErrors?: FieldErrors;
        businessContext?: BusinessContext;
      };

      if (!response.ok || !payload.businessContext) {
        setFieldErrors(payload.fieldErrors ?? {});
        setError(payload.error ?? "Could not improve business context.");
        return;
      }

      setPreview(payload.businessContext);
      setNotice("Review the AI-improved preview before accepting it.");
    } catch {
      setError("Network error. Please try improving the context again.");
    } finally {
      setIsImproving(false);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
      <section className="rounded-lg border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold">Saved context</h2>
            <p className="mt-1 text-sm text-neutral-600">
              List fields are edited one item per line.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              className="inline-flex items-center gap-2 rounded-md border border-neutral-300 px-4 py-3 text-sm font-semibold text-neutral-900 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isSaving || isImproving}
              onClick={improveContext}
              type="button"
            >
              <Sparkles aria-hidden="true" className="size-4" />
              {isImproving ? "Improving..." : "Improve with AI"}
            </button>
            <button
              className="inline-flex items-center gap-2 rounded-md bg-neutral-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isSaving || isImproving}
              onClick={() => void saveContext()}
              type="button"
            >
              <Save aria-hidden="true" className="size-4" />
              {isSaving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </div>

        {error ? (
          <div className="mb-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
            {error}
          </div>
        ) : null}
        {notice ? (
          <div className="mb-5 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
            {notice}
          </div>
        ) : null}

        <div className="grid gap-5 lg:grid-cols-2">
          {textFields.map((field) => (
            <EditorField
              error={fieldErrors[field.name]?.[0]}
              key={field.name}
              label={field.label}
              multiline={field.multiline}
              onChange={(value) => updateValue(field.name, value)}
              placeholder={field.placeholder}
              required={field.required}
              value={values[field.name]}
            />
          ))}
          {arrayFields.map((field) => (
            <EditorField
              error={fieldErrors[field.name]?.[0]}
              key={field.name}
              label={field.label}
              multiline
              onChange={(value) => updateValue(field.name, value)}
              placeholder={field.placeholder}
              value={values[field.name]}
            />
          ))}
        </div>
      </section>

      <aside className="rounded-lg border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-xl font-semibold">AI preview</h2>
        <p className="mt-1 text-sm leading-6 text-neutral-600">
          The AI suggestion is not saved until you accept it.
        </p>

        {preview ? (
          <div className="mt-5">
            <PreviewContext context={preview} />
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                className="inline-flex items-center gap-2 rounded-md bg-neutral-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isSaving}
                onClick={() => void saveContext(preview)}
                type="button"
              >
                <Check aria-hidden="true" className="size-4" />
                {isSaving ? "Saving..." : "Accept and save"}
              </button>
              <button
                className="inline-flex items-center gap-2 rounded-md border border-neutral-300 px-4 py-3 text-sm font-semibold text-neutral-900 transition hover:bg-neutral-50"
                onClick={() => setPreview(null)}
                type="button"
              >
                <X aria-hidden="true" className="size-4" />
                Dismiss
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 rounded-lg border border-dashed border-neutral-300 bg-neutral-50 p-5 text-sm leading-6 text-neutral-600">
            Click Improve with AI to generate a cleaner version here.
          </div>
        )}
      </aside>
    </div>
  );
}

function EditorField({
  label,
  value,
  placeholder,
  onChange,
  multiline,
  required,
  error
}: {
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  required?: boolean;
  error?: string;
}) {
  return (
    <label className={multiline ? "grid gap-2 lg:col-span-2" : "grid gap-2"}>
      <span className="text-sm font-semibold text-neutral-900">
        {label}
        {required ? <span className="text-emerald-700"> *</span> : null}
      </span>
      {multiline ? (
        <textarea
          className="min-h-28 resize-y rounded-md border border-neutral-300 bg-white px-3 py-3 text-sm leading-6 outline-none transition placeholder:text-neutral-400 focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100"
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          value={value}
        />
      ) : (
        <input
          className="rounded-md border border-neutral-300 bg-white px-3 py-3 text-sm outline-none transition placeholder:text-neutral-400 focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100"
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          type="text"
          value={value}
        />
      )}
      {error ? (
        <span className="text-sm font-medium text-red-700">{error}</span>
      ) : null}
    </label>
  );
}

function PreviewContext({ context }: { context: BusinessContext }) {
  const previewItems = [
    { label: "Summary", value: context.summary },
    { label: "Goals", value: context.goals.join("\n") },
    { label: "Bottlenecks", value: context.bottlenecks.join("\n") },
    { label: "Missing info", value: context.missingInfo.join("\n") }
  ];

  return (
    <div className="space-y-4">
      {previewItems.map((item) => (
        <div className="rounded-md bg-neutral-50 p-4" key={item.label}>
          <h3 className="text-sm font-semibold text-neutral-900">{item.label}</h3>
          <p className="mt-2 whitespace-pre-line text-sm leading-6 text-neutral-700">
            {item.value || "No suggestion."}
          </p>
        </div>
      ))}
    </div>
  );
}

function formValuesFromContext(context: BusinessContext): FormValues {
  return {
    businessName: context.businessName ?? "",
    industry: context.industry ?? "",
    countryOrMarket: context.countryOrMarket ?? "",
    preferredLanguage: context.preferredLanguage ?? "",
    businessModel: context.businessModel ?? "",
    pricingModel: context.pricingModel ?? "",
    brandVoice: context.brandVoice ?? "",
    summary: context.summary,
    productsOrServices: context.productsOrServices.join("\n"),
    targetCustomers: context.targetCustomers.join("\n"),
    customerPainPoints: context.customerPainPoints.join("\n"),
    salesChannels: context.salesChannels.join("\n"),
    marketingChannels: context.marketingChannels.join("\n"),
    competitors: context.competitors.join("\n"),
    goals: context.goals.join("\n"),
    bottlenecks: context.bottlenecks.join("\n"),
    constraints: context.constraints.join("\n"),
    avoid: context.avoid.join("\n"),
    strengths: context.strengths.join("\n"),
    weaknesses: context.weaknesses.join("\n"),
    missingInfo: context.missingInfo.join("\n")
  };
}

function optionalText(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

function parseList(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((item) => item.trim().replace(/^[-*]\s+/, ""))
    .filter(Boolean);
}
