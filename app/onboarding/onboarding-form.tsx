"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type FieldName =
  | "businessName"
  | "industry"
  | "countryOrMarket"
  | "preferredLanguage"
  | "offer"
  | "mainProductOrService"
  | "pricingModel"
  | "targetCustomers"
  | "customerPainPoints"
  | "salesChannels"
  | "marketingChannels"
  | "goals"
  | "bottlenecks"
  | "constraints"
  | "competitors"
  | "brandVoice"
  | "avoid";

type FieldConfig = {
  name: FieldName;
  label: string;
  placeholder: string;
  multiline?: boolean;
  required?: boolean;
};

type StepConfig = {
  title: string;
  fields: FieldConfig[];
};

type FieldErrors = Partial<Record<FieldName, string[]>>;

const steps: StepConfig[] = [
  {
    title: "Business basics",
    fields: [
      {
        name: "businessName",
        label: "Business name",
        placeholder: "Acme Studio",
        required: true
      },
      {
        name: "industry",
        label: "Industry",
        placeholder: "B2B services, retail, SaaS, food, education...",
        required: true
      },
      {
        name: "countryOrMarket",
        label: "Country / market",
        placeholder: "United States, Thailand, EU, global...",
        required: true
      },
      {
        name: "preferredLanguage",
        label: "Preferred language",
        placeholder: "English",
        required: true
      }
    ]
  },
  {
    title: "Offer",
    fields: [
      {
        name: "offer",
        label: "What do you sell?",
        placeholder: "Describe the main offer in plain language.",
        multiline: true,
        required: true
      },
      {
        name: "mainProductOrService",
        label: "Main product/service",
        placeholder: "The primary thing customers buy from you.",
        required: true
      },
      {
        name: "pricingModel",
        label: "Pricing model",
        placeholder: "One-time fee, monthly retainer, subscription, packages...",
        multiline: true
      }
    ]
  },
  {
    title: "Customers",
    fields: [
      {
        name: "targetCustomers",
        label: "Target customers",
        placeholder: "Who buys from you? Include segments, roles, or company types.",
        multiline: true,
        required: true
      },
      {
        name: "customerPainPoints",
        label: "Main customer pain points",
        placeholder: "What problems push them to look for a solution?",
        multiline: true
      }
    ]
  },
  {
    title: "Growth",
    fields: [
      {
        name: "salesChannels",
        label: "Current sales channels",
        placeholder: "Referrals, outbound, marketplace, website, partners...",
        multiline: true
      },
      {
        name: "marketingChannels",
        label: "Current marketing channels",
        placeholder: "LinkedIn, SEO, paid ads, events, email, TikTok...",
        multiline: true
      },
      {
        name: "goals",
        label: "Top 3 business goals",
        placeholder: "List the outcomes you want this quarter.",
        multiline: true,
        required: true
      }
    ]
  },
  {
    title: "Problems",
    fields: [
      {
        name: "bottlenecks",
        label: "Top 3 bottlenecks",
        placeholder: "What is slowing growth or execution right now?",
        multiline: true,
        required: true
      },
      {
        name: "constraints",
        label: "Constraints",
        placeholder: "Budget, time, team size, skills, legal limits, operations...",
        multiline: true
      },
      {
        name: "competitors",
        label: "Competitors",
        placeholder: "Direct competitors or alternatives customers compare you with.",
        multiline: true
      }
    ]
  },
  {
    title: "Brand",
    fields: [
      {
        name: "brandVoice",
        label: "Brand voice",
        placeholder: "Direct, premium, playful, technical, calm, founder-led...",
        multiline: true
      },
      {
        name: "avoid",
        label: "Things the AI should avoid",
        placeholder: "Claims, channels, tactics, words, or advice that do not fit.",
        multiline: true
      }
    ]
  }
];

const initialValues: Record<FieldName, string> = {
  businessName: "",
  industry: "",
  countryOrMarket: "",
  preferredLanguage: "English",
  offer: "",
  mainProductOrService: "",
  pricingModel: "",
  targetCustomers: "",
  customerPainPoints: "",
  salesChannels: "",
  marketingChannels: "",
  goals: "",
  bottlenecks: "",
  constraints: "",
  competitors: "",
  brandVoice: "",
  avoid: ""
};

export function OnboardingForm() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const step = steps[currentStep];
  const progress = useMemo(
    () => Math.round(((currentStep + 1) / steps.length) * 100),
    [currentStep]
  );

  function updateValue(name: FieldName, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
    setError("");
  }

  function validateCurrentStep() {
    const errors: FieldErrors = {};

    for (const field of step.fields) {
      if (field.required && !values[field.name].trim()) {
        errors[field.name] = [`${field.label} is required.`];
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function goNext() {
    if (!validateCurrentStep()) {
      setError("Complete the required fields before continuing.");
      return;
    }

    setError("");
    setCurrentStep((value) => Math.min(value + 1, steps.length - 1));
  }

  function goBack() {
    setError("");
    setCurrentStep((value) => Math.max(value - 1, 0));
  }

  async function handleSubmit() {
    if (!validateCurrentStep()) {
      setError("Complete the required fields before creating your context.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    setFieldErrors({});

    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(values)
      });

      const payload = (await response.json()) as {
        error?: string;
        fieldErrors?: FieldErrors;
      };

      if (!response.ok) {
        setFieldErrors(payload.fieldErrors ?? {});
        setError(payload.error ?? "Onboarding failed. Please try again.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f5ef] px-4 py-6 text-neutral-950 sm:px-6 lg:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-6xl gap-8 lg:grid-cols-[280px_1fr]">
        <aside className="flex flex-col justify-between border-b border-neutral-200 pb-6 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
              Business Context
            </p>
            <h1 className="mt-4 text-3xl font-semibold leading-tight">
              Build the memory your AI will use.
            </h1>
            <p className="mt-4 text-sm leading-6 text-neutral-700">
              Step {currentStep + 1} of {steps.length}
            </p>
          </div>
          <ol className="mt-8 space-y-2">
            {steps.map((item, index) => (
              <li key={item.title}>
                <button
                  className={`w-full rounded-md px-3 py-2 text-left text-sm transition ${
                    index === currentStep
                      ? "bg-neutral-950 font-semibold text-white"
                      : index < currentStep
                        ? "bg-emerald-50 text-emerald-900"
                        : "text-neutral-600"
                  }`}
                  disabled={isSubmitting || index > currentStep}
                  onClick={() => setCurrentStep(index)}
                  type="button"
                >
                  {item.title}
                </button>
              </li>
            ))}
          </ol>
        </aside>

        <section className="flex items-center">
          <div className="w-full">
            <div className="mb-6 h-2 overflow-hidden rounded-full bg-neutral-200">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="rounded-lg border border-neutral-200 bg-white p-5 shadow-sm sm:p-8">
              <div className="mb-8">
                <p className="text-sm font-medium text-emerald-700">
                  {String(currentStep + 1).padStart(2, "0")}
                </p>
                <h2 className="mt-2 text-2xl font-semibold">{step.title}</h2>
              </div>

              <div className="grid gap-5">
                {step.fields.map((field) => (
                  <label className="grid gap-2" key={field.name}>
                    <span className="text-sm font-semibold text-neutral-900">
                      {field.label}
                      {field.required ? (
                        <span className="text-emerald-700"> *</span>
                      ) : null}
                    </span>
                    {field.multiline ? (
                      <textarea
                        className="min-h-28 resize-y rounded-md border border-neutral-300 bg-white px-3 py-3 text-sm leading-6 outline-none transition placeholder:text-neutral-400 focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100"
                        disabled={isSubmitting}
                        onChange={(event) =>
                          updateValue(field.name, event.target.value)
                        }
                        placeholder={field.placeholder}
                        value={values[field.name]}
                      />
                    ) : (
                      <input
                        className="rounded-md border border-neutral-300 bg-white px-3 py-3 text-sm outline-none transition placeholder:text-neutral-400 focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100"
                        disabled={isSubmitting}
                        onChange={(event) =>
                          updateValue(field.name, event.target.value)
                        }
                        placeholder={field.placeholder}
                        type="text"
                        value={values[field.name]}
                      />
                    )}
                    {fieldErrors[field.name]?.map((message) => (
                      <span
                        className="text-sm font-medium text-red-700"
                        key={message}
                      >
                        {message}
                      </span>
                    ))}
                  </label>
                ))}
              </div>

              {error ? (
                <div className="mt-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                  {error}
                </div>
              ) : null}

              <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  className="rounded-md border border-neutral-300 px-4 py-3 text-sm font-semibold text-neutral-900 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={currentStep === 0 || isSubmitting}
                  onClick={goBack}
                  type="button"
                >
                  Back
                </button>
                {currentStep === steps.length - 1 ? (
                  <button
                    className="rounded-md bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={isSubmitting}
                    onClick={handleSubmit}
                    type="button"
                  >
                    {isSubmitting ? "Creating context..." : "Create Business Context"}
                  </button>
                ) : (
                  <button
                    className="rounded-md bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={isSubmitting}
                    onClick={goNext}
                    type="button"
                  >
                    Continue
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
