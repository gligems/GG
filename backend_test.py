import json
import os
import urllib.error
import urllib.request

BASE = os.environ.get("NEXT_PUBLIC_BASE_URL", "https://gli-gems-preview.preview.emergentagent.com").rstrip("/") + "/api"


def request(path, method="GET", payload=None):
    data = None if payload is None else json.dumps(payload).encode()
    req = urllib.request.Request(BASE + path, data=data, method=method, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=20) as response:
            raw = response.read().decode()
            return response.status, json.loads(raw), raw
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode()
        try:
            body = json.loads(raw)
        except json.JSONDecodeError:
            body = None
        return exc.code, body, raw


def check(label, condition, detail):
    print(f"{'PASS' if condition else 'FAIL'}: {label} - {detail}")
    return condition


def main():
    results = []
    status, body, raw = request("/health")
    results.append(check("GET /health", status == 200 and body == {"ok": True, "mode": "demo", "service": "gli-gems"}, f"status={status} body={body}"))
    status, body, raw = request("/products")
    results.append(check("GET /products", status == 200 and body.get("mode") == "demo" and isinstance(body.get("data"), list) and len(body["data"]) == 3 and all(set(p) >= {"id", "name", "slug", "price", "stock", "published"} for p in body["data"]), f"status={status} shape={body}"))
    status, body, raw = request("/orders", "POST", {"customer": {"name": "Ananya Mehta", "email": "ananya.mehta@example.com"}, "items": [{"productId": "GG-1001", "quantity": 1}], "currency": "INR"})
    results.append(check("POST /orders valid", status == 201 and body.get("status") == "pending" and body.get("paymentStatus") == "unpaid" and body.get("mode") == "demo" and body.get("summary", {}).get("items"), f"status={status} body={body}"))
    status, body, raw = request("/orders", "POST", None)
    results.append(check("POST /orders malformed JSON", status == 201 and body.get("status") == "pending" and body.get("summary") == {}, f"status={status} body={body}"))
    status, body, raw = request("/orders", "POST", {"items": "not-an-array", "total": "invalid"})
    results.append(check("POST /orders malformed payload", status == 201 and body.get("summary", {}).get("items") == "not-an-array", f"status={status} body={body}"))
    status, body, raw = request("/does-not-exist")
    results.append(check("GET unknown API route", status == 404 and body == {"error": "Route not found"}, f"status={status} body={body}"))
    status, body, raw = request("/does-not-exist", "POST", {})
    results.append(check("POST unknown API route", status == 404 and body == {"error": "Route not found"}, f"status={status} body={body}"))
    print(f"RESULT: {sum(results)}/{len(results)} checks passed")
    raise SystemExit(0 if all(results) else 1)


if __name__ == "__main__":
    main()
