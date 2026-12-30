import json
from pathlib import Path

path = Path(
    r"C:\Users\Shashank\.cursor\projects\c-Users-Shashank-Documents-client-panel"
    r"\attachments\5989634e-c1ab-4834-8dab-fcbb680c9eac"
    r"\voice-agent-platform-openapi-refreshed_2.json"
)
spec = json.loads(path.read_text(encoding="utf-8"))
for p in sorted(spec.get("paths", {})):
    if "/admin/tenants/" not in p or "calls" not in p:
        continue
    for method, op in spec["paths"][p].items():
        if method not in ("get", "post", "put", "patch", "delete"):
            continue
        tags = op.get("tags", [])
        if not any("admin-call-history" in t.lower() for t in tags):
            continue
        params = [
            f"{x.get('name')} ({x.get('in')})"
            + (f" required" if x.get("required") else "")
            for x in op.get("parameters", [])
        ]
        print(f"{method.upper():6} {p}")
        print(f"       {op.get('summary', '')}")
        for line in params:
            print(f"       - {line}")
        print()