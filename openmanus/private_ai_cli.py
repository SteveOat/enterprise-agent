from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from app.private_ai.core import (  # noqa: E402
    answer_chat,
    dumps,
    provider_status,
    roles_payload,
    verify_access,
)


def read_payload() -> dict:
    raw = sys.stdin.read().strip()
    if not raw:
        return {}
    value = json.loads(raw)
    if not isinstance(value, dict):
        raise ValueError("Payload must be a JSON object.")
    return value


def main() -> int:
    command = sys.argv[1] if len(sys.argv) > 1 else ""

    try:
        payload = read_payload()
        if command == "chat":
            result = answer_chat(payload)
        elif command == "verify":
            result = verify_access()
        elif command == "roles":
            result = roles_payload()
        elif command == "status":
            result = provider_status(payload)
        else:
            raise ValueError("Unknown private AI command.")

        print(dumps(result))
        return 0
    except Exception as exc:
        print(dumps({"error": str(exc)}), file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
