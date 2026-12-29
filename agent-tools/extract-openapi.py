import json
import sys

import utils.transport
import utils.session
path = sys.argv[1] if len(sys.argv) > 1 else "swagger-api-docs.json"
with open(path, encoding="utf-8") as f:
    spec = json.load(f)

schemas = spec.get("components", {}).get("schemas", {})


def ref_name(ref):
    if not ref:
        return None
    return ref.split("/")[-1]


def schema_summary(schema, depth=0):
    if not schema or depth > 3:
        return "object"
    if "$ref" in schema:
        return ref_name(schema["$ref"])
    t = schema.get("type")
    if t == "array":
        return f"array of {schema_summary(schema.get('items'), depth + 1)}"
    if t == "object" or "properties" in schema:
        props = schema.get("properties", {})
        req = set(schema.get("required") or [])
        if not props:
            if schema.get("additionalProperties"):
                return "Record<string,string>"
            return "object"
        parts = []
        for k, v in props.items():
            star = "*" if k in req else ""
            if "$ref" in v:
                parts.append(f"{k}{star}: {ref_name(v['$ref'])}")
            elif v.get("type") == "array":
                it = v.get("items", {})
                parts.append(
                    f"{k}{star}: array of {ref_name(it.get('$ref')) or schema_summary(it, depth + 1)}"
                )
            elif v.get("type"):
                fmt = v.get("format", "")
                en = v.get("enum")
                if en:
                    parts.append(f"{k}{star}: enum {en}")
                else:
                    suffix = f" ({fmt})" if fmt else ""
                    parts.append(f"{k}{star}: {v['type']}{suffix}")
            else:
                parts.append(f"{k}{star}: {schema_summary(v, depth + 1)}")
        tail = " ..." if len(parts) > 14 else ""
        return "{ " + ", ".join(parts[:14]) + tail + " }"
    if "enum" in schema:
        return "enum " + str(schema["enum"])
    return t or "unknown"


def expand_schema(name):
    if name not in schemas:
        return name
    return schema_summary(schemas[name])


print(f"# {spec.get('info', {}).get('title', 'API')} ({spec.get('info', {}).get('version', '')})")
print(f"Base: `{spec.get('servers', [{}])[0].get('url', '')}`")
print()
print("---")
print()

paths = spec.get("paths", {})
for p in sorted(paths.keys()):
    for method, op in sorted(paths[p].items()):
        if method not in ("get", "post", "put", "patch", "delete"):
            continue
        m = method.upper()
        print(f"## {m} `{p}`")
        print(op.get("summary", ""))
        print(f"- **Tags:** {', '.join(op.get('tags', []))}")
        sec = op.get("security", [])
        if sec:
            print(f"- **Auth:** {', '.join(sec[0].keys())}")
        else:
            print("- **Auth:** none")
        params = op.get("parameters", [])
        if params:
            print("- **Parameters:**")
            for par in params:
                loc = par["in"]
                name = par["name"]
                req = "required" if par.get("required") else "optional"
                sch = par.get("schema", {})
                en = sch.get("enum")
                typ = f"enum {en}" if en else sch.get("type") or ref_name(sch.get("$ref")) or ""
                default = sch.get("default")
                ex = par.get("example", default)
                extra = f", default `{default}`" if default is not None and "default" in sch else ""
                if ex != "" and ex is not None:
                    extra += f", example `{ex}`"
                print(f"  - `{name}` ({loc}, {req}): {typ}{extra}")
        rb = op.get("requestBody")
        if rb:
            app_json = rb.get("content", {}).get("application/json", {})
            sch = app_json.get("schema", {})
            sn = ref_name(sch.get("$ref")) if "$ref" in sch else None
            print("- **Request body** (`application/json`):")
            if sn:
                print(f"  - Schema: **{sn}** → {expand_schema(sn)}")
            else:
                print(f"  - {schema_summary(sch)}")
            examples = app_json.get("examples", {})
            for ek, ev in examples.items():
                val = ev.get("value")
                if val:
                    print(f"  - Example *{ek}*: `{json.dumps(val)}`")
        else:
            print("- **Request body:** none")
        print("- **Responses:**")
        for code, resp in sorted(op.get("responses", {}).items(), key=lambda x: x[0]):
            desc = resp.get("description", "")
            content = resp.get("content", {})
            body = ""
            for ct, cdef in content.items():
                if "json" in ct or ct == "application/json":
                    sch = cdef.get("schema", {})
                    sn = ref_name(sch.get("$ref")) if "$ref" in sch else None
                    body = f"**{sn}** → {expand_schema(sn)}" if sn else schema_summary(sch)
                    break
            line = f"  - `{code}` {desc}"
            if body:
                line += f" — {body}"
            print(line)
        print()

print("---")
print("## Schema reference (detail)")
print()
for name in sorted(schemas.keys()):
    print(f"### {name}")
    print(expand_schema(name))
    print()