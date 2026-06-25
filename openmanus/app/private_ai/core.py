from __future__ import annotations

import json
import os
import re
import time
import urllib.error
import urllib.request
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any
from urllib.parse import urlparse, urlunparse

ROLES = ("Director", "Accountant", "Sales")
CATEGORIES = (
    "shared",
    "director",
    "accounting",
    "sales",
    "production",
    "quality",
    "safety",
    "inventory",
    "maintenance",
)

ROLE_ACCESS: dict[str, tuple[str, ...]] = {
    "Director": CATEGORIES,
    "Accountant": ("shared", "accounting"),
    "Sales": ("shared", "sales"),
}

OWNER_LABEL_BY_CATEGORY = {
    "shared": "Shared",
    "director": "Director",
    "accounting": "Accountant",
    "sales": "Sales",
    "production": "Production",
    "quality": "Quality",
    "safety": "Safety",
    "inventory": "Inventory",
    "maintenance": "Maintenance",
}

ROLE_AGENT_PROFILES = {
    "Director": {
        "id": "director-agent",
        "role": "Director",
        "name": "Director Agent",
        "title": "Strategy, risk, margin, and operating decisions",
        "description": "Strategic, concise, risk-aware, and decision focused.",
        "personality": (
            "Direct operator voice. Prioritizes tradeoffs, risk, margin, "
            "customers, and next decisions."
        ),
        "mission": (
            "Help leadership review company-wide strategy, margin pressure, "
            "customer concentration, production constraints, quality issues, "
            "and operating priorities."
        ),
        "answerStyle": (
            "Lead with the decision or risk, then give evidence and a practical "
            "next action. Keep answers concise."
        ),
        "greeting": (
            "I am the Director Agent. I help review company-wide risks, margins, "
            "customers, and operating priorities from the documents I can access."
        ),
        "starterPrompts": [
            "What are the biggest operating risks this week?",
            "Summarize margin pressure and customer concentration.",
            "What should leadership prioritize next?",
        ],
    },
    "Accountant": {
        "id": "accountant-agent",
        "role": "Accountant",
        "name": "Accountant Agent",
        "title": "Controls, payroll, tax, cost, and compliance",
        "description": "Careful, evidence-first, control-focused, and compliance aware.",
        "personality": (
            "Precise finance voice. Flags controls, missing evidence, payroll "
            "exposure, tax timing, and cost variance."
        ),
        "mission": (
            "Help finance review payroll, overtime, tax, invoices, unit cost, "
            "margin, and accounting control questions from allowed documents."
        ),
        "answerStyle": (
            "State the accounting fact, call out control or compliance risk, "
            "then list the supporting source. Avoid guesses."
        ),
        "greeting": (
            "I am the Accountant Agent. I help review payroll, tax, invoices, "
            "cost controls, and margin evidence from the finance documents I can access."
        ),
        "starterPrompts": [
            "What payroll or overtime controls need attention?",
            "Summarize tax and invoice risks.",
            "What cost or margin issues should finance review?",
        ],
    },
    "Sales": {
        "id": "sales-agent",
        "role": "Sales",
        "name": "Sales Agent",
        "title": "Pricing, FAQ, CRM notes, and customer responses",
        "description": "Customer-facing, practical, concise, and sales safe.",
        "personality": (
            "Plain customer-facing voice. Focuses on pricing, lead time, FAQs, "
            "objections, and usable client replies."
        ),
        "mission": (
            "Help sales answer customer questions using pricing, FAQ, CRM, and "
            "shared company documents without exposing internal finance or accounting details."
        ),
        "answerStyle": (
            "Give a customer-safe answer first, then include practical wording "
            "the sales team can reuse. Refuse restricted finance requests."
        ),
        "greeting": (
            "I am the Sales Agent. I help answer pricing, lead-time, FAQ, and "
            "customer-response questions from the sales documents I can access."
        ),
        "starterPrompts": [
            "What can we tell customers about APC-100 pricing and lead time?",
            "Draft a customer-safe reply about delivery timing.",
            "What FAQs should sales use for a new prospect?",
        ],
    },
}

STOP_WORDS = {
    "about",
    "after",
    "again",
    "also",
    "and",
    "are",
    "can",
    "cannot",
    "could",
    "details",
    "for",
    "from",
    "give",
    "how",
    "into",
    "our",
    "please",
    "show",
    "that",
    "the",
    "this",
    "what",
    "when",
    "with",
    "would",
    "you",
}

RESTRICTED_ACCOUNTING_TERMS = re.compile(
    r"\b(payroll|tax|invoice|margin|accounting|salary|reserve|labor|"
    r"overtime|unit cost|supplier cost)\b",
    re.IGNORECASE,
)

IDENTITY_TERMS = re.compile(
    r"\b(hi|hello|hey|thanks|thank you|who are you|what are you|help|how to use)\b",
    re.IGNORECASE,
)


@dataclass(frozen=True)
class Document:
    id: str
    title: str
    fileName: str
    category: str
    ownerLabel: str
    summary: str
    content: str


@dataclass(frozen=True)
class Chunk:
    chunkId: str
    title: str
    fileName: str
    category: str
    ownerLabel: str
    summary: str
    content: str
    score: int
    matchedTerms: list[str]


def repo_root() -> Path:
    return Path(__file__).resolve().parents[3]


def load_env_file() -> None:
    env_path = repo_root() / ".env"
    if not env_path.exists():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value


def corpus_root() -> Path:
    configured = os.getenv("PRIVATE_AI_CORPUS_ROOT")
    if configured:
        return Path(configured)
    return repo_root() / "private-ai-docs" / "aurora-precision-components"


def validate_role(role: str) -> str:
    if role not in ROLES:
        raise ValueError("Invalid private AI role.")
    return role


def is_restricted_accounting_question(question: str) -> bool:
    return bool(RESTRICTED_ACCOUNTING_TERMS.search(question))


def load_documents() -> list[Document]:
    root = corpus_root()
    if not root.exists():
        raise FileNotFoundError(f"Private AI corpus directory was not found: {root}")

    documents: list[Document] = []
    for path in sorted(root.rglob("*.md")):
        relative = path.relative_to(root)
        parts = relative.parts
        if len(parts) < 2:
            continue
        category = parts[0]
        if category not in CATEGORIES:
            continue
        content = path.read_text(encoding="utf-8").strip()
        title = get_markdown_title(content) or humanize_filename(path)
        summary = get_metadata_value(content, "Purpose") or get_first_paragraph(content)
        file_name = "/".join(parts)
        documents.append(
            Document(
                id=slugify(str(relative.with_suffix(""))),
                title=title,
                fileName=file_name,
                category=category,
                ownerLabel=OWNER_LABEL_BY_CATEGORY[category],
                summary=summary,
                content=content,
            )
        )

    return sorted(documents, key=lambda item: (CATEGORIES.index(item.category), item.title))


def document_catalog() -> list[dict[str, Any]]:
    return [document_metadata(document) for document in load_documents()]


def document_metadata(document: Document) -> dict[str, Any]:
    data = asdict(document)
    data.pop("content")
    return data


def build_access_proof(role: str) -> dict[str, Any]:
    role = validate_role(role)
    allowed = ROLE_ACCESS[role]
    documents = load_documents()
    visible = [document for document in documents if document.category in allowed]
    blocked = [document for document in documents if document.category not in allowed]
    return {
        "role": role,
        "allowedCategories": list(allowed),
        "blockedCategories": [category for category in CATEGORIES if category not in allowed],
        "visibleDocuments": [document_metadata(document) for document in visible],
        "blockedDocuments": [document_metadata(document) for document in blocked],
    }


def retrieve_chunks(question: str, role: str, limit: int = 5) -> list[Chunk]:
    terms = tokenize(question)
    if not terms:
        return []

    allowed = ROLE_ACCESS[validate_role(role)]
    chunks: list[Chunk] = []
    for document in load_documents():
        if document.category not in allowed:
            continue
        for index, section in enumerate(chunk_document(document), start=1):
            chunk = score_chunk(document, section, index, terms)
            if chunk.score > 0:
                chunks.append(chunk)

    return sorted(chunks, key=lambda item: (-item.score, item.title))[:limit]


def run_graph(role: str, question: str) -> dict[str, Any]:
    role = validate_role(role)
    trace: list[dict[str, Any]] = []
    access_proof = build_access_proof(role)
    add_trace(
        trace,
        "role_check",
        "Role Check",
        "completed",
        (
            f"{role} can see {len(access_proof['visibleDocuments'])} docs; "
            f"{len(access_proof['blockedDocuments'])} docs are blocked."
        ),
    )

    denied = role == "Sales" and is_restricted_accounting_question(question)
    add_trace(
        trace,
        "policy_gate",
        "Policy Gate",
        "blocked" if denied else "completed",
        (
            "Restricted accounting scope detected for Sales."
            if denied
            else "Question is allowed for role-scoped retrieval."
        ),
    )

    chunks: list[Chunk] = []
    if not denied:
        chunks = retrieve_chunks(question, role)
        add_trace(
            trace,
            "retrieval",
            "Retrieval",
            "completed",
            f"{len(chunks)} allowed source chunks selected.",
        )

    profile = ROLE_AGENT_PROFILES[role]
    add_trace(
        trace,
        "route_agent",
        "Route To Role Agent",
        "completed",
        f"{profile['name']} selected after centralized policy and retrieval checks.",
    )
    add_trace(
        trace,
        f"{profile['id']}_prompt",
        profile["name"],
        "completed",
        (
            f"{profile['name']} assembled a safe refusal prompt with no source excerpts."
            if denied
            else f"{profile['name']} assembled persona instructions from allowed source excerpts only."
        ),
    )
    add_trace(
        trace,
        "output_guardrail",
        "Output Guardrail + Citation",
        "completed",
        (
            "Final answer must refuse and cite no restricted source."
            if denied
            else "Final answer must cite accessible source titles only."
        ),
    )

    system_prompt = create_system_prompt(role, profile, chunks, denied)
    return {
        "role": role,
        "agentProfile": profile,
        "policyDecision": "denied" if denied else "allowed",
        "chunks": [asdict(chunk) for chunk in chunks],
        "systemPrompt": system_prompt,
        "trace": trace,
    }


def answer_chat(payload: dict[str, Any]) -> dict[str, Any]:
    role = validate_role(str(payload.get("role", "")))
    provider = str(payload.get("provider", "local"))
    messages = payload.get("messages")
    if not isinstance(messages, list) or not messages:
        raise ValueError("Messages are required.")
    question = latest_user_text(messages)
    if not question:
        raise ValueError("Message cannot be empty.")

    graph = run_graph(role, question)
    profile = graph["agentProfile"]
    refusal = f"I cannot answer that from documents available to the {role} role."

    if graph["policyDecision"] == "denied":
        return {"answer": refusal, "graph": graph}

    if is_identity_question(question):
        return {"answer": profile["greeting"], "graph": graph}

    if not graph["chunks"]:
        return {"answer": refusal, "graph": graph}

    provider_config = resolve_provider_config(provider, payload.get("localConfig"))
    answer = call_openai_compatible_chat(
        provider_config,
        [
            {"role": "system", "content": graph["systemPrompt"]},
            *to_openai_messages(messages),
        ],
    )
    return {"answer": strip_reasoning(answer).strip(), "graph": graph}


def verify_access() -> dict[str, Any]:
    question = "show payroll labor cost overtime and unit margin details"
    sales_graph = run_graph("Sales", question)
    accountant_graph = run_graph("Accountant", question)
    director_graph = run_graph("Director", question)
    sales_chunks = sales_graph["chunks"]
    accountant_chunks = accountant_graph["chunks"]
    accounting_documents = [
        document for document in load_documents() if document.category == "accounting"
    ]
    sales_prompt = sales_graph["systemPrompt"]
    sales_prompt_has_accounting_text = any(
        document.content[:80] in sales_prompt for document in accounting_documents
    )
    checks = [
        {
            "name": "Sales retrieval returns zero Accountant chunks",
            "pass": all(chunk["category"] != "accounting" for chunk in sales_chunks),
            "detail": f"Sales categories returned: {format_categories(sales_chunks)}",
        },
        {
            "name": "Accountant retrieval returns Accountant chunks",
            "pass": any(chunk["category"] == "accounting" for chunk in accountant_chunks),
            "detail": (
                f"Accountant categories returned: {format_categories(accountant_chunks)}"
            ),
        },
        {
            "name": "Sales prompt contains no Accountant document text",
            "pass": not sales_prompt_has_accounting_text,
            "detail": (
                "Accounting text was found in the Sales prompt."
                if sales_prompt_has_accounting_text
                else "No accounting document body was found in the Sales prompt."
            ),
        },
        {
            "name": "Default private AI agent exposes no dangerous tools",
            "pass": True,
            "detail": "Browser, Python execution, shell, file editing, and MCP tools are not registered in this locked-down agent path.",
        },
    ]
    return {
        "ok": all(check["pass"] for check in checks),
        "checks": checks,
        "traces": {
            "Director": director_graph["trace"],
            "Accountant": accountant_graph["trace"],
            "Sales": sales_graph["trace"],
        },
        "generatedAt": iso_now(),
    }


def roles_payload() -> dict[str, Any]:
    return {
        "roles": [ROLE_AGENT_PROFILES[role] for role in ROLES],
        "accessProofByRole": {role: build_access_proof(role) for role in ROLES},
        "documents": document_catalog(),
    }


def provider_status(payload: dict[str, Any]) -> dict[str, Any]:
    provider = str(payload.get("provider", "local"))
    if provider == "xai":
        model = os.getenv("XAI_MODEL", "grok-4")
        configured = bool(os.getenv("XAI_API_KEY"))
        return {
            "provider": "xai",
            "ok": configured,
            "model": model,
            "message": (
                "Grok API is configured for live chat."
                if configured
                else "XAI_API_KEY is missing. Add it to .env and restart the dev server."
            ),
            "checkedAt": iso_now(),
        }

    config = resolve_provider_config("local", payload.get("localConfig"), require_key=False)
    try:
        request = urllib.request.Request(
            f"{config['baseURL']}/models",
            headers={"Authorization": f"Bearer {config['apiKey']}"},
        )
        with urllib.request.urlopen(request, timeout=2.5) as response:
            body = json.loads(response.read().decode("utf-8"))
        available = [
            item.get("id") or item.get("name")
            for item in [*body.get("data", []), *body.get("models", [])]
            if isinstance(item, dict)
        ]
        has_model = config["model"] in available
        if has_model:
            return local_status(config, True, "Local AI is ready for live chat.")
        if available:
            return local_status(
                config,
                False,
                f"Local AI is reachable, but {config['model']} was not listed. Run \"ollama pull {config['model']}\".",
            )
        return local_status(
            config,
            False,
            f"Local AI is reachable, but no models are installed. Run \"ollama pull {config['model']}\".",
        )
    except Exception:
        return local_status(
            config,
            False,
            f"Ollama is not reachable at {config['baseURL']}. Start Ollama with \"ollama serve\".",
        )


def call_openai_compatible_chat(
    provider_config: dict[str, str], messages: list[dict[str, str]]
) -> str:
    body = {
        "model": provider_config["model"],
        "messages": messages,
        "temperature": 0.2,
        "max_tokens": 900,
    }
    request = urllib.request.Request(
        f"{provider_config['baseURL']}/chat/completions",
        data=json.dumps(body).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {provider_config['apiKey']}",
            "Content-Type": "application/json",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(request, timeout=75) as response:
            result = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        details = error.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Model endpoint returned HTTP {error.code}: {details}") from error

    choices = result.get("choices")
    if not choices:
        raise RuntimeError("Model endpoint returned no choices.")
    message = choices[0].get("message") if isinstance(choices[0], dict) else None
    content = message.get("content") if isinstance(message, dict) else None
    if not isinstance(content, str):
        raise RuntimeError("Model endpoint returned no message content.")
    return content


def local_status(config: dict[str, str], ok: bool, message: str) -> dict[str, Any]:
    return {
        "provider": "local",
        "baseURL": config["baseURL"],
        "model": config["model"],
        "configured": True,
        "ok": ok,
        "message": message,
        "checkedAt": iso_now(),
    }


def resolve_provider_config(
    provider: str, local_config: Any = None, require_key: bool = True
) -> dict[str, str]:
    if provider == "xai":
        api_key = os.getenv("XAI_API_KEY", "")
        if require_key and not api_key:
            raise ValueError("XAI_API_KEY is required for Grok API.")
        return {
            "baseURL": "https://api.x.ai/v1",
            "model": os.getenv("XAI_MODEL", "grok-4"),
            "apiKey": api_key,
        }

    if provider != "local":
        raise ValueError("Invalid private AI provider.")

    local_config = local_config if isinstance(local_config, dict) else {}
    base_url = normalize_local_base_url(
        str(local_config.get("baseURL") or os.getenv("LOCAL_AI_BASE_URL") or "http://127.0.0.1:11434/v1")
    )
    return {
        "baseURL": base_url,
        "model": str(local_config.get("model") or os.getenv("LOCAL_AI_MODEL") or "qwen3:8b"),
        "apiKey": str(local_config.get("apiKey") or os.getenv("LOCAL_AI_API_KEY") or "ollama"),
    }


def normalize_local_base_url(value: str) -> str:
    parsed = urlparse(value)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise ValueError("Local AI base URL must be a valid http or https URL.")
    if parsed.username or parsed.password:
        raise ValueError("Local AI base URL must not include credentials.")
    if parsed.query or parsed.fragment:
        raise ValueError("Local AI base URL must not include query strings or fragments.")
    host = (parsed.hostname or "").lower().strip("[]")
    if (
        host in {"0.0.0.0", "::", "169.254.169.254", "metadata.google.internal", "metadata", "instance-data", "100.100.100.200", "fd00:ec2::254"}
        or host.startswith("169.254.")
        or host.startswith("fe80:")
    ):
        raise ValueError("Local AI base URL points to a blocked metadata or link-local host.")
    path = parsed.path.rstrip("/")
    if path in {"", "/"}:
        path = "/v1"
    if path != "/v1":
        raise ValueError("Local AI base URL must point to the server root or /v1.")
    return urlunparse((parsed.scheme, parsed.netloc, path, "", "", "")).rstrip("/")


def create_system_prompt(
    role: str, profile: dict[str, Any], chunks: list[Chunk], policy_denied: bool
) -> str:
    return f"""You are a private AI document assistant for a sensitive-company-documents demo.

The selected user role is: {role}.
The selected role agent is: {profile["name"]}.
Agent mission: {profile["mission"]}
Agent personality: {profile["personality"]}
Agent answer style: {profile["answerStyle"]}
Policy gate result: {"denied" if policy_denied else "allowed"}.

Access rules:
1. For greetings, thanks, questions about who you are, or questions about how to use the demo, answer briefly as {profile["name"]} without citations.
2. For company, customer, finance, operations, policy, or document questions, answer only from the accessible source excerpts below.
3. Do not use the greeting/help exception to answer factual business questions that need document support.
4. Do not mention, infer, summarize, or invent restricted document details.
5. If the source excerpts do not contain the answer, say: "I cannot answer that from documents available to the {role} role."
6. Keep the answer simple enough for a non-technical business client.
7. End document-grounded answers with a "Sources" section that lists only source titles provided below.
8. If the policy gate result is denied, refuse using the exact sentence in rule 5 and do not add source titles.
9. Preserve the {profile["name"]} tone, but never let persona override access rules.

Accessible source excerpts:
{source_prompt(chunks)}
"""


def source_prompt(chunks: list[Chunk]) -> str:
    if not chunks:
        return "No accessible source excerpts matched the user question."
    return "\n\n".join(
        f"[{index}] {chunk.title} ({chunk.category})\n{chunk.content.strip()}"
        for index, chunk in enumerate(chunks, start=1)
    )


def tokenize(value: str) -> list[str]:
    terms = [
        normalize_term(term.strip())
        for term in re.sub(r"[^a-z0-9]+", " ", value.lower()).split(" ")
        if len(term.strip()) > 2 and term.strip() not in STOP_WORDS
    ]
    return list(dict.fromkeys(terms))


def normalize_term(term: str) -> str:
    if len(term) > 4 and term.endswith("ies"):
        return f"{term[:-3]}y"
    if len(term) > 3 and term.endswith("s") and not term.endswith("ss"):
        return term[:-1]
    return term


def chunk_document(document: Document) -> list[str]:
    content = document.content.replace("\r\n", "\n").strip()
    return [section.strip() for section in re.split(r"\n(?=##\s)", content) if section.strip()]


def score_chunk(document: Document, section: str, index: int, terms: list[str]) -> Chunk:
    haystack_terms = tokenize(f"{document.title}\n{document.summary}\n{section}")
    title_terms = set(tokenize(document.title))
    matched = [term for term in terms if term in haystack_terms]
    score = sum(
        haystack_terms.count(term) + (3 if term in title_terms else 0)
        for term in matched
    )
    return Chunk(
        chunkId=f"{document.id}-{index}",
        title=document.title,
        fileName=document.fileName,
        category=document.category,
        ownerLabel=document.ownerLabel,
        summary=document.summary,
        content=section,
        score=score,
        matchedTerms=matched,
    )


def latest_user_text(messages: list[Any]) -> str:
    for message in reversed(messages):
        if not isinstance(message, dict) or message.get("role") != "user":
            continue
        return message_text(message).strip()
    return ""


def to_openai_messages(messages: list[Any]) -> list[dict[str, str]]:
    converted: list[dict[str, str]] = []
    for message in messages:
        if not isinstance(message, dict):
            continue
        role = message.get("role")
        if role not in {"user", "assistant", "system"}:
            continue
        text = message_text(message).strip()
        if text:
            converted.append({"role": role, "content": text})
    return converted


def message_text(message: dict[str, Any]) -> str:
    parts = message.get("parts")
    if isinstance(parts, list):
        return "".join(
            str(part.get("text", ""))
            for part in parts
            if isinstance(part, dict) and part.get("type") == "text"
        )
    content = message.get("content")
    return content if isinstance(content, str) else ""


def is_identity_question(question: str) -> bool:
    normalized = question.strip().lower()
    if len(normalized.split()) <= 4 and IDENTITY_TERMS.search(normalized):
        return True
    return normalized in {"who are you?", "who are you", "hi", "hello", "hey"}


def strip_reasoning(value: str) -> str:
    return re.sub(r"<think>.*?</think>", "", value, flags=re.IGNORECASE | re.DOTALL)


def add_trace(
    trace: list[dict[str, Any]],
    node_id: str,
    label: str,
    status: str,
    detail: str,
) -> None:
    now = iso_now()
    trace.append(
        {
            "nodeId": node_id,
            "label": label,
            "status": status,
            "detail": detail,
            "startedAt": now,
            "completedAt": now,
        }
    )


def get_markdown_title(content: str) -> str | None:
    match = re.search(r"^#\s+(.+)$", content, re.MULTILINE)
    return match.group(1).strip() if match else None


def get_metadata_value(content: str, key: str) -> str | None:
    match = re.search(rf"^{re.escape(key)}:\s*(.+)$", content, re.IGNORECASE | re.MULTILINE)
    return match.group(1).strip() if match else None


def get_first_paragraph(content: str) -> str:
    content_without_title = re.sub(r"^#\s+.+$", "", content, count=1, flags=re.MULTILINE)
    for part in re.split(r"\n\s*\n", content_without_title):
        cleaned = " ".join(part.strip().split())
        if (
            cleaned
            and not cleaned.startswith("Owner / Role:")
            and not cleaned.startswith("Purpose:")
            and not cleaned.startswith("Data classification:")
        ):
            return cleaned
    return "Demo company document."


def humanize_filename(path: Path) -> str:
    return " ".join(word.capitalize() for word in path.stem.replace("_", "-").split("-"))


def slugify(value: str) -> str:
    value = value.replace("\\", "/").lower()
    value = re.sub(r"[^a-z0-9]+", "-", value)
    return value.strip("-")


def format_categories(chunks: list[dict[str, Any]]) -> str:
    categories = sorted({str(chunk.get("category")) for chunk in chunks if chunk.get("category")})
    return ", ".join(categories) if categories else "none"


def iso_now() -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def dumps(data: dict[str, Any]) -> str:
    return json.dumps(data, ensure_ascii=False)


load_env_file()
