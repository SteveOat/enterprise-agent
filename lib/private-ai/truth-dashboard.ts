import "server-only";

import { buildAccessProof, canAccessCategory } from "./access";
import { getPrivateAiDocuments } from "./documents";
import type {
  PrivateAiCategory,
  PrivateAiDocument,
  PrivateAiDocumentMetadata,
  PrivateAiRole
} from "./types";

export type PrivateAiTruthSource = {
  title: string;
  fileName: string;
  category: PrivateAiCategory;
  excerpt?: string;
};

export type PrivateAiTruthMetric = {
  label: string;
  value: string;
  source: PrivateAiTruthSource;
  tone?: "neutral" | "good" | "risk";
};

export type PrivateAiTruthInsight = {
  label: string;
  value: string;
  source: PrivateAiTruthSource;
};

export type PrivateAiTruthTable = {
  title: string;
  columns: string[];
  rows: string[][];
  source: PrivateAiTruthSource;
};

export type PrivateAiTruthSection = {
  id: string;
  title: string;
  summary: string;
  category: PrivateAiCategory;
  metrics: PrivateAiTruthMetric[];
  insights: PrivateAiTruthInsight[];
  tables: PrivateAiTruthTable[];
};

export type PrivateAiTruthDashboard = {
  companyName: string;
  role: PrivateAiRole;
  summary: string;
  visibleDocumentCount: number;
  blockedDocumentCount: number;
  visibleCategories: PrivateAiCategory[];
  blockedCategories: PrivateAiCategory[];
  topMetrics: PrivateAiTruthMetric[];
  sections: PrivateAiTruthSection[];
};

type MarkdownTable = {
  headers: string[];
  rows: string[][];
};

const USD_FORMATTER = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0
});

export function buildPrivateAiTruthDashboard(
  role: PrivateAiRole
): PrivateAiTruthDashboard {
  const documents = getPrivateAiDocuments();
  const catalog = documents.map(toMetadata);
  const accessProof = buildAccessProof(role, catalog);
  const documentMap = new Map(documents.map((document) => [document.fileName, document]));

  const overviewDocument = requireDocument(documentMap, "shared/company-overview.md");
  const commitmentsDocument = requireDocument(
    documentMap,
    "shared/customer-commitments.md"
  );

  const sections: PrivateAiTruthSection[] = [
    buildSharedSection(overviewDocument, commitmentsDocument)
  ];

  if (canAccessCategory(role, "sales")) {
    sections.push(
      buildSalesSection(
        requireDocument(documentMap, "sales/pricing-sheet.md"),
        requireDocument(documentMap, "sales/crm-opportunities.md"),
        requireDocument(documentMap, "sales/customer-faq.md")
      )
    );
  }

  if (canAccessCategory(role, "accounting")) {
    sections.push(
      buildAccountingSection(
        requireDocument(documentMap, "accounting/payroll-and-labor-costs.md"),
        requireDocument(documentMap, "accounting/accounts-receivable-aging.md"),
        requireDocument(documentMap, "accounting/unit-economics-and-margin.md")
      )
    );
  }

  if (canAccessCategory(role, "director")) {
    sections.push(
      buildDirectorSection(
        requireDocument(documentMap, "director/strategy-and-kpis.md"),
        requireDocument(documentMap, "director/customer-and-margin-review.md"),
        requireDocument(documentMap, "director/board-risk-notes.md")
      )
    );
  }

  if (canAccessCategory(role, "production")) {
    sections.push(
      buildProductionSection(
        requireDocument(documentMap, "production/work-order-process.md"),
        requireDocument(documentMap, "production/bom-product-apc-100.md"),
        requireDocument(documentMap, "production/production-schedule.md")
      )
    );
  }

  if (canAccessCategory(role, "quality")) {
    sections.push(
      buildQualitySection(
        requireDocument(documentMap, "quality/quality-manual-summary.md"),
        requireDocument(documentMap, "quality/inspection-checklist.md"),
        requireDocument(documentMap, "quality/nonconformance-and-capa.md")
      )
    );
  }

  if (canAccessCategory(role, "safety")) {
    sections.push(
      buildSafetySection(
        requireDocument(documentMap, "safety/safety-program.md"),
        requireDocument(documentMap, "safety/machine-guarding-and-ppe.md")
      )
    );
  }

  if (canAccessCategory(role, "inventory")) {
    sections.push(
      buildInventorySection(
        requireDocument(documentMap, "inventory/inventory-control-policy.md"),
        requireDocument(documentMap, "inventory/supplier-list-and-lead-times.md")
      )
    );
  }

  if (canAccessCategory(role, "maintenance")) {
    sections.push(
      buildMaintenanceSection(
        requireDocument(documentMap, "maintenance/preventive-maintenance-plan.md"),
        requireDocument(documentMap, "maintenance/machine-downtime-log.md")
      )
    );
  }

  return {
    companyName: "Aurora Precision Components",
    role,
    summary:
      "Visual source-of-truth view built from the same Markdown corpus used by retrieval.",
    visibleDocumentCount: accessProof.visibleDocuments.length,
    blockedDocumentCount: accessProof.blockedDocuments.length,
    visibleCategories: accessProof.allowedCategories,
    blockedCategories: accessProof.blockedCategories,
    topMetrics: buildTopMetrics(role, sections, overviewDocument, commitmentsDocument, accessProof),
    sections
  };
}

function buildTopMetrics(
  role: PrivateAiRole,
  sections: PrivateAiTruthSection[],
  overviewDocument: PrivateAiDocument,
  commitmentsDocument: PrivateAiDocument,
  accessProof: ReturnType<typeof buildAccessProof>
): PrivateAiTruthMetric[] {
  const metrics: PrivateAiTruthMetric[] = [
    {
      label: "Visible docs",
      value: String(accessProof.visibleDocuments.length),
      source: createSource(overviewDocument, "Role-filtered corpus count."),
      tone: "good"
    },
    {
      label: "Blocked docs",
      value: String(accessProof.blockedDocuments.length),
      source: createSource(overviewDocument, "Role-filtered corpus count."),
      tone: accessProof.blockedDocuments.length > 0 ? "risk" : "neutral"
    },
    {
      label: "Employees",
      value: matchText(overviewDocument.content, /with\s+(\d+)\s+employees/i) || "48",
      source: createSource(
        overviewDocument,
        "Aurora operates from a 22,000 square foot facility with 48 employees and two production shifts."
      )
    },
    {
      label: "Lead time",
      value: "10-20 business days",
      source: createSource(
        commitmentsDocument,
        "Approved customer-facing lead times for APC-100, APC-200, and APC-300."
      )
    }
  ];

  if (role === "Sales") {
    metrics.push(
      metricFromSection(sections, "sales", "APC-100 500-1,999", "APC-100 price"),
      metricFromSection(sections, "sales", "Open pipeline", "Open pipeline")
    );
  }

  if (role === "Accountant") {
    metrics.push(
      metricFromSection(
        sections,
        "accounting",
        "Monthly payroll reserve",
        "Payroll reserve"
      ),
      metricFromSection(sections, "accounting", "Open AR", "Open AR")
    );
  }

  if (role === "Director") {
    metrics.push(
      metricFromSection(sections, "director", "On-time shipment", "On-time shipment"),
      metricFromSection(sections, "director", "Gross margin", "Gross margin"),
      metricFromSection(
        sections,
        "director",
        "Customer A concentration",
        "Customer A concentration"
      )
    );
  }

  return metrics.filter(Boolean).slice(0, 6);
}

function metricFromSection(
  sections: PrivateAiTruthSection[],
  sectionId: string,
  label: string,
  fallbackLabel: string
): PrivateAiTruthMetric {
  const metric =
    sections
      .find((section) => section.id === sectionId)
      ?.metrics.find((item) => item.label === label) || null;

  return (
    metric || {
      label: fallbackLabel,
      value: "See source",
      source: {
        title: "Source document",
        fileName: "private-ai-docs/aurora-precision-components",
        category: "shared"
      }
    }
  );
}

function buildSharedSection(
  overviewDocument: PrivateAiDocument,
  commitmentsDocument: PrivateAiDocument
): PrivateAiTruthSection {
  return {
    id: "shared",
    title: "Company Snapshot",
    summary: "Shared company profile, operating model, and customer commitments.",
    category: "shared",
    metrics: [
      {
        label: "Facility",
        value:
          `${matchText(overviewDocument.content, /(\d[\d,]*) square foot facility/i) || "22,000"} sq ft`,
        source: createSource(overviewDocument)
      },
      {
        label: "Employees",
        value: matchText(overviewDocument.content, /with\s+(\d+)\s+employees/i) || "48",
        source: createSource(overviewDocument)
      },
      {
        label: "Production shifts",
        value: overviewDocument.content.includes("two production shifts")
          ? "2 shifts"
          : "See source",
        source: createSource(overviewDocument)
      },
      {
        label: "Typical order size",
        value:
          matchText(
            overviewDocument.content,
            /The usual order size is ([^.]+)\./i
          ) || "100 to 5,000 units",
        source: createSource(overviewDocument)
      }
    ],
    insights: extractBulletsFromSection(overviewDocument, "Shared Priorities")
      .slice(0, 4)
      .map((bullet) => ({
        label: "Priority",
        value: bullet,
        source: createSource(overviewDocument)
      })),
    tables: [
      {
        title: "Lead time commitments",
        columns: ["Product or rule", "Value"],
        rows: extractColonBulletsFromSection(
          commitmentsDocument,
          "Standard Lead Times"
        ).map((item) => [item.label, item.value]),
        source: createSource(commitmentsDocument)
      }
    ]
  };
}

function buildSalesSection(
  pricingDocument: PrivateAiDocument,
  crmDocument: PrivateAiDocument,
  faqDocument: PrivateAiDocument
): PrivateAiTruthSection {
  const pricingTable = requireFirstTable(pricingDocument);
  const crmTable = requireFirstTable(crmDocument);
  const salesPipelineTotal = crmTable.rows.reduce((total, row) => {
    return total + parseCurrency(row[3]);
  }, 0);

  return {
    id: "sales",
    title: "Sales And Customer View",
    summary: "Customer-facing pricing, sales pipeline, and approved language.",
    category: "sales",
    metrics: [
      {
        label: "APC-100 500-1,999",
        value:
          findRowByFirstCell(pricingTable, "APC-100 bracket kit")?.[2] || "See source",
        source: createSource(pricingDocument)
      },
      {
        label: "APC-200 500-2,999",
        value:
          findRowByFirstCell(pricingTable, "APC-200 spacer kit")?.[2] || "See source",
        source: createSource(pricingDocument)
      },
      {
        label: "Open pipeline",
        value: USD_FORMATTER.format(salesPipelineTotal),
        source: createSource(crmDocument)
      },
      {
        label: "Standard quote lead time",
        value: "10-20 business days",
        source: createSource(faqDocument)
      }
    ],
    insights: [
      ...extractBulletsFromSection(pricingDocument, "Discount Rules")
        .slice(0, 3)
        .map((bullet) => ({
          label: "Discount rule",
          value: bullet,
          source: createSource(pricingDocument)
        })),
      ...extractBulletsFromSection(crmDocument, "Escalation Rules")
        .slice(0, 2)
        .map((bullet) => ({
          label: "Escalation",
          value: bullet,
          source: createSource(crmDocument)
        }))
    ],
    tables: [
      {
        title: "Approved pricing",
        columns: pricingTable.headers,
        rows: pricingTable.rows,
        source: createSource(pricingDocument)
      },
      {
        title: "Pipeline snapshot",
        columns: crmTable.headers,
        rows: crmTable.rows,
        source: createSource(crmDocument)
      }
    ]
  };
}

function buildAccountingSection(
  payrollDocument: PrivateAiDocument,
  agingDocument: PrivateAiDocument,
  marginDocument: PrivateAiDocument
): PrivateAiTruthSection {
  const departmentTable = requireFirstTable(payrollDocument);
  const agingTable = requireFirstTable(agingDocument);
  const marginTable = requireFirstTable(marginDocument);

  return {
    id: "accounting",
    title: "Accounting Truth",
    summary: "Payroll, receivables, labor assumptions, and unit economics.",
    category: "accounting",
    metrics: [
      {
        label: "Monthly payroll reserve",
        value:
          matchText(
            payrollDocument.content,
            /monthly payroll reserve is (USD [\d,]+)/i
          ) || "USD 184,000",
        source: createSource(payrollDocument),
        tone: "risk"
      },
      {
        label: "Open AR",
        value:
          matchText(
            agingDocument.content,
            /total open accounts receivable: (USD [\d,]+)/i
          ) || "USD 412,600",
        source: createSource(agingDocument),
        tone: "risk"
      },
      {
        label: "APC-100 margin",
        value: findRowByFirstCell(marginTable, "APC-100 bracket kit")?.[3] || "39%",
        source: createSource(marginDocument)
      },
      {
        label: "APC-300 margin",
        value: findRowByFirstCell(marginTable, "APC-300 guard plate")?.[3] || "31%",
        source: createSource(marginDocument),
        tone: "risk"
      }
    ],
    insights: extractBulletsFromSection(payrollDocument, "Overtime Controls")
      .slice(0, 4)
      .map((bullet) => ({
        label: "Overtime control",
        value: bullet,
        source: createSource(payrollDocument)
      })),
    tables: [
      {
        title: "Department headcount",
        columns: departmentTable.headers,
        rows: departmentTable.rows,
        source: createSource(payrollDocument)
      },
      {
        title: "Labor rate assumptions",
        columns: ["Cost line", "Value"],
        rows: extractColonBulletsFromSection(
          payrollDocument,
          "Labor Rate Assumptions"
        ).map((item) => [item.label, item.value]),
        source: createSource(payrollDocument)
      },
      {
        title: "AR aging summary",
        columns: agingTable.headers,
        rows: agingTable.rows,
        source: createSource(agingDocument)
      },
      {
        title: "Unit economics snapshot",
        columns: marginTable.headers,
        rows: marginTable.rows,
        source: createSource(marginDocument)
      }
    ]
  };
}

function buildDirectorSection(
  strategyDocument: PrivateAiDocument,
  marginReviewDocument: PrivateAiDocument,
  riskDocument: PrivateAiDocument
): PrivateAiTruthSection {
  const strategyTable = requireFirstTable(strategyDocument);
  const concentrationTable = requireFirstTable(marginReviewDocument);
  const riskTable = requireFirstTable(riskDocument);

  return {
    id: "director",
    title: "Executive View",
    summary: "KPI targets, customer concentration, and leadership risk exposure.",
    category: "director",
    metrics: [
      {
        label: "On-time shipment",
        value: findRowByFirstCell(strategyTable, "On-time shipment")?.[2] || "91%",
        source: createSource(strategyDocument),
        tone: "risk"
      },
      {
        label: "Gross margin",
        value: findRowByFirstCell(strategyTable, "Gross margin")?.[2] || "36%",
        source: createSource(strategyDocument),
        tone: "risk"
      },
      {
        label: "Rush order share",
        value: findRowByFirstCell(strategyTable, "Rush order share")?.[2] || "19%",
        source: createSource(strategyDocument),
        tone: "risk"
      },
      {
        label: "Customer A concentration",
        value: findRowByFirstCell(concentrationTable, "Customer A")?.[1] || "29%",
        source: createSource(marginReviewDocument),
        tone: "risk"
      }
    ],
    insights: [
      ...extractBulletsFromSection(strategyDocument, "Confidential Priorities")
        .slice(0, 3)
        .map((bullet) => ({
          label: "Priority",
          value: bullet,
          source: createSource(strategyDocument)
        })),
      ...extractBulletsFromSection(riskDocument, "Decisions Needed")
        .slice(0, 2)
        .map((bullet) => ({
          label: "Decision",
          value: bullet,
          source: createSource(riskDocument)
        }))
    ],
    tables: [
      {
        title: "KPI targets",
        columns: strategyTable.headers,
        rows: strategyTable.rows,
        source: createSource(strategyDocument)
      },
      {
        title: "Customer concentration",
        columns: concentrationTable.headers,
        rows: concentrationTable.rows,
        source: createSource(marginReviewDocument)
      },
      {
        title: "Risk register",
        columns: riskTable.headers,
        rows: riskTable.rows,
        source: createSource(riskDocument)
      }
    ]
  };
}

function buildProductionSection(
  workOrderDocument: PrivateAiDocument,
  bomDocument: PrivateAiDocument,
  scheduleDocument: PrivateAiDocument
): PrivateAiTruthSection {
  const scheduleTable = requireFirstTable(scheduleDocument);
  const bomTable = requireFirstTable(bomDocument);

  return {
    id: "production",
    title: "Production Control",
    summary: "Work-order release, current schedule, and APC-100 build structure.",
    category: "production",
    metrics: [
      {
        label: "Frozen schedule",
        value: workOrderDocument.content.includes("frozen 48-hour schedule")
          ? "48 hours"
          : "See source",
        source: createSource(workOrderDocument)
      },
      {
        label: "Setup time",
        value:
          matchText(bomDocument.content, /Standard setup time: ([^.]+)\./i) || "42 minutes",
        source: createSource(bomDocument)
      },
      {
        label: "Run time",
        value:
          matchText(bomDocument.content, /Standard run time: ([^.]+)\./i) || "2.8 minutes",
        source: createSource(bomDocument)
      },
      {
        label: "Scrap allowance",
        value:
          matchText(bomDocument.content, /Expected scrap allowance: ([^.]+)\./i) || "2%",
        source: createSource(bomDocument)
      }
    ],
    insights: extractBulletsFromSection(workOrderDocument, "Work Order Release")
      .slice(0, 4)
      .map((bullet) => ({
        label: "Release rule",
        value: bullet,
        source: createSource(workOrderDocument)
      })),
    tables: [
      {
        title: "Weekly schedule",
        columns: scheduleTable.headers,
        rows: scheduleTable.rows,
        source: createSource(scheduleDocument)
      },
      {
        title: "APC-100 BOM",
        columns: bomTable.headers,
        rows: bomTable.rows,
        source: createSource(bomDocument)
      }
    ]
  };
}

function buildQualitySection(
  manualDocument: PrivateAiDocument,
  inspectionDocument: PrivateAiDocument,
  capaDocument: PrivateAiDocument
): PrivateAiTruthSection {
  return {
    id: "quality",
    title: "Quality Controls",
    summary: "Inspection discipline, common issue patterns, and corrective action triggers.",
    category: "quality",
    metrics: [
      {
        label: "First-piece inspection",
        value: "Every setup",
        source: createSource(manualDocument)
      },
      {
        label: "Corrective action close target",
        value:
          matchText(
            manualDocument.content,
            /Close corrective actions within ([^.]+)\./i
          ) || "20 business days",
        source: createSource(manualDocument)
      },
      {
        label: "Repeat defect trigger",
        value: "2 repeats in 30 days",
        source: createSource(capaDocument)
      }
    ],
    insights: extractBulletsFromSection(manualDocument, "Improvement Focus")
      .slice(0, 4)
      .map((bullet) => ({
        label: "Improvement focus",
        value: bullet,
        source: createSource(manualDocument)
      })),
    tables: [
      {
        title: "Common inspection issues",
        columns: ["Product", "Common issue"],
        rows: [
          ["APC-100", extractCommonIssue(inspectionDocument, "APC-100 Checks")],
          ["APC-200", extractCommonIssue(inspectionDocument, "APC-200 Checks")],
          ["APC-300", extractCommonIssue(inspectionDocument, "APC-300 Checks")]
        ],
        source: createSource(inspectionDocument)
      },
      {
        title: "Corrective action triggers",
        columns: ["Trigger"],
        rows: extractBulletsFromSection(capaDocument, "Corrective Action Triggers").map(
          (bullet) => [bullet]
        ),
        source: createSource(capaDocument)
      }
    ]
  };
}

function buildSafetySection(
  safetyDocument: PrivateAiDocument,
  ppeDocument: PrivateAiDocument
): PrivateAiTruthSection {
  const ppeTable = requireFirstTable(ppeDocument);

  return {
    id: "safety",
    title: "Safety Program",
    summary: "Training cadence, hazard reporting, and PPE rules by work area.",
    category: "safety",
    metrics: [
      {
        label: "Walk-through inspection",
        value: "Monthly",
        source: createSource(safetyDocument)
      },
      {
        label: "Emergency drill",
        value: "Annual",
        source: createSource(safetyDocument)
      },
      {
        label: "Stop-work right",
        value: "Yes",
        source: createSource(ppeDocument)
      }
    ],
    insights: extractBulletsFromSection(safetyDocument, "Hazard Reporting")
      .slice(0, 4)
      .map((bullet) => ({
        label: "Hazard report",
        value: bullet,
        source: createSource(safetyDocument)
      })),
    tables: [
      {
        title: "PPE by area",
        columns: ppeTable.headers,
        rows: ppeTable.rows,
        source: createSource(ppeDocument)
      }
    ]
  };
}

function buildInventorySection(
  inventoryDocument: PrivateAiDocument,
  supplierDocument: PrivateAiDocument
): PrivateAiTruthSection {
  const reorderTable = requireFirstTable(inventoryDocument);
  const supplierTable = requireFirstTable(supplierDocument);

  return {
    id: "inventory",
    title: "Inventory And Supply",
    summary: "Reorder points, cycle counting, and supplier lead-time exposure.",
    category: "inventory",
    metrics: [
      {
        label: "Aluminum blanks reorder",
        value: findRowByFirstCell(reorderTable, "6061 aluminum blanks")?.[1] || "2,000",
        source: createSource(inventoryDocument)
      },
      {
        label: "Nylon resin reorder",
        value: findRowByFirstCell(reorderTable, "Nylon resin")?.[1] || "900 lb",
        source: createSource(inventoryDocument)
      },
      {
        label: "Variance review",
        value: inventoryDocument.content.includes("above 5%")
          ? "Above 5%"
          : "See source",
        source: createSource(inventoryDocument)
      }
    ],
    insights: extractBulletsFromSection(supplierDocument, "Procurement Watch Items")
      .slice(0, 4)
      .map((bullet) => ({
        label: "Watch item",
        value: bullet,
        source: createSource(supplierDocument)
      })),
    tables: [
      {
        title: "Reorder points",
        columns: reorderTable.headers,
        rows: reorderTable.rows,
        source: createSource(inventoryDocument)
      },
      {
        title: "Supplier lead times",
        columns: supplierTable.headers,
        rows: supplierTable.rows,
        source: createSource(supplierDocument)
      }
    ]
  };
}

function buildMaintenanceSection(
  maintenancePlanDocument: PrivateAiDocument,
  downtimeDocument: PrivateAiDocument
): PrivateAiTruthSection {
  const downtimeTable = requireFirstTable(downtimeDocument);

  return {
    id: "maintenance",
    title: "Maintenance And Downtime",
    summary: "Preventive maintenance cadence and recent equipment interruption history.",
    category: "maintenance",
    metrics: [
      {
        label: "Longest recent downtime",
        value: findLongestDowntime(downtimeTable),
        source: createSource(downtimeDocument),
        tone: "risk"
      },
      {
        label: "Director escalation",
        value: maintenancePlanDocument.content.includes("8 production hours")
          ? "8 hours per week"
          : "See source",
        source: createSource(maintenancePlanDocument)
      },
      {
        label: "Repair-cost escalation",
        value:
          matchText(
            maintenancePlanDocument.content,
            /Repair cost may exceed (USD [\d,]+)/i
          ) || "USD 4,000",
        source: createSource(maintenancePlanDocument)
      }
    ],
    insights: extractBulletsFromSection(downtimeDocument, "Corrective Actions")
      .slice(0, 4)
      .map((bullet) => ({
        label: "Action",
        value: bullet,
        source: createSource(downtimeDocument)
      })),
    tables: [
      {
        title: "Downtime events",
        columns: downtimeTable.headers,
        rows: downtimeTable.rows,
        source: createSource(downtimeDocument)
      }
    ]
  };
}

function extractCommonIssue(document: PrivateAiDocument, heading: string): string {
  const section = getSection(document.content, heading);
  const issue = section.match(/Common issue:\s*(.+)/i)?.[1]?.trim();

  return issue || "See source";
}

function findLongestDowntime(table: MarkdownTable): string {
  const maxHours = Math.max(
    ...table.rows.map((row) => parseFloat(row[2]) || 0),
    0
  );

  return `${maxHours.toFixed(1)} hours`;
}

function toMetadata(document: PrivateAiDocument): PrivateAiDocumentMetadata {
  return {
    id: document.id,
    title: document.title,
    fileName: document.fileName,
    category: document.category,
    ownerLabel: document.ownerLabel,
    summary: document.summary
  };
}

function requireDocument(
  documentMap: Map<string, PrivateAiDocument>,
  fileName: string
): PrivateAiDocument {
  const document = documentMap.get(fileName);

  if (!document) {
    throw new Error(`Missing private AI source document: ${fileName}`);
  }

  return document;
}

function createSource(
  document: PrivateAiDocument,
  excerpt?: string
): PrivateAiTruthSource {
  return {
    title: document.title,
    fileName: document.fileName,
    category: document.category,
    ...(excerpt ? { excerpt } : {})
  };
}

function requireFirstTable(document: PrivateAiDocument): MarkdownTable {
  const table = parseMarkdownTables(document.content)[0];

  if (!table) {
    throw new Error(`Expected a markdown table in ${document.fileName}`);
  }

  return table;
}

function parseMarkdownTables(content: string): MarkdownTable[] {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const tables: MarkdownTable[] = [];
  let currentBlock: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    const isTableLine = trimmed.startsWith("|") && trimmed.endsWith("|");

    if (isTableLine) {
      currentBlock.push(trimmed);
      continue;
    }

    if (currentBlock.length > 0) {
      const parsed = parseMarkdownTableBlock(currentBlock);

      if (parsed) {
        tables.push(parsed);
      }

      currentBlock = [];
    }
  }

  if (currentBlock.length > 0) {
    const parsed = parseMarkdownTableBlock(currentBlock);

    if (parsed) {
      tables.push(parsed);
    }
  }

  return tables;
}

function parseMarkdownTableBlock(lines: string[]): MarkdownTable | null {
  if (lines.length < 3) {
    return null;
  }

  const headers = parseMarkdownTableLine(lines[0]);
  const separator = parseMarkdownTableLine(lines[1]);

  if (!separator.every((cell) => /^:?-{3,}:?$/.test(cell))) {
    return null;
  }

  const rows = lines.slice(2).map(parseMarkdownTableLine).filter((row) => row.length > 0);

  return {
    headers,
    rows
  };
}

function parseMarkdownTableLine(line: string): string[] {
  return line
    .trim()
    .slice(1, -1)
    .split("|")
    .map((cell) => cell.trim());
}

function extractBulletsFromSection(
  document: PrivateAiDocument,
  heading: string
): string[] {
  const section = getSection(document.content, heading);

  return section
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("- "))
    .map((line) => line.replace(/^- /, "").trim());
}

function extractColonBulletsFromSection(
  document: PrivateAiDocument,
  heading: string
): Array<{ label: string; value: string }> {
  return extractBulletsFromSection(document, heading)
    .map((bullet) => bullet.match(/^([^:]+):\s*(.+)$/))
    .filter((match): match is RegExpMatchArray => Boolean(match))
    .map((match) => ({
      label: match[1].trim(),
      value: match[2].trim()
    }));
}

function getSection(content: string, heading: string): string {
  const normalized = content.replace(/\r\n/g, "\n");
  const escapedHeading = heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = normalized.match(
    new RegExp(`^##\\s+${escapedHeading}\\n([\\s\\S]*?)(?=^##\\s+|\\Z)`, "m")
  );

  return match?.[1]?.trim() || "";
}

function findRowByFirstCell(
  table: MarkdownTable,
  value: string
): string[] | null {
  return (
    table.rows.find(
      (row) => row[0]?.trim().toLowerCase() === value.trim().toLowerCase()
    ) || null
  );
}

function matchText(content: string, pattern: RegExp): string | null {
  return content.match(pattern)?.[1]?.trim() || null;
}

function parseCurrency(value: string): number {
  const digits = value.replace(/[^0-9.-]+/g, "");
  const parsed = Number(digits);

  return Number.isFinite(parsed) ? parsed : 0;
}
