import json
import os
import socket
import urllib.error
import urllib.parse
import urllib.request

from .models import Scheme
from .sample_data import DEFAULT_SCHEMES


def normalize_text(value):
    return value.strip().lower()


def normalize_multi_value(value):
    return {item.strip().lower() for item in value.split(",") if item.strip()}


def split_document_list(value):
    return [item.strip() for item in value.split(",") if item.strip()]


def classify_document(document_name):
    lowered = document_name.lower()
    tags = []

    if any(keyword in lowered for keyword in ["aadhaar", "id", "identity", "photo"]):
        tags.append("identity")
    if any(keyword in lowered for keyword in ["bank", "passbook", "account", "ifsc"]):
        tags.append("banking")
    if any(keyword in lowered for keyword in ["income", "salary"]):
        tags.append("income")
    if any(keyword in lowered for keyword in ["mark sheet", "certificate", "degree", "education", "admission"]):
        tags.append("education")
    if any(keyword in lowered for keyword in ["land", "property", "farmer", "khata", "record"]):
        tags.append("property")
    if any(keyword in lowered for keyword in ["address", "residence", "domicile"]):
        tags.append("address")

    return tags or ["general"]


def seed_default_schemes():
    for scheme_data in DEFAULT_SCHEMES:
        existing = Scheme.objects.filter(name=scheme_data["name"]).order_by("id")

        if existing.exists():
            primary = existing.first()

            # Keep one canonical row when duplicates already exist in DB.
            for duplicate in existing[1:]:
                duplicate.is_active = False
                duplicate.save(update_fields=["is_active"])

            for field_name, field_value in scheme_data.items():
                setattr(primary, field_name, field_value)
            primary.save()
        else:
            Scheme.objects.create(**scheme_data)


def scheme_matches_profile(scheme, profile):
    reasons = []

    if profile["age"] < scheme.age_min or profile["age"] > scheme.age_max:
        reasons.append(f"Age must be between {scheme.age_min} and {scheme.age_max}.")

    if scheme.income_max and profile["annual_income"] > scheme.income_max:
        reasons.append(f"Annual income must be at or below {scheme.income_max}.")

    occupation_set = normalize_multi_value(scheme.occupations)
    if occupation_set and normalize_text(profile["occupation"]) not in occupation_set:
        reasons.append("Occupation is not in the eligible list.")

    category_set = normalize_multi_value(scheme.categories)
    if category_set and normalize_text(profile["category"]) not in category_set:
        reasons.append("Category is not eligible.")

    location_set = normalize_multi_value(scheme.locations)
    if location_set and normalize_text(profile["location"]) not in location_set:
        reasons.append("Location is not covered by this scheme.")

    gender_set = normalize_multi_value(scheme.genders)
    if gender_set and normalize_text(profile["gender"]) not in gender_set:
        reasons.append("Gender is not eligible for this scheme.")

    return len(reasons) == 0, reasons


def build_document_tracker(scheme):
    documents = split_document_list(scheme.required_documents)

    return {
        "status": "ready" if documents else "unknown",
        "summary": "Bring the listed documents before visiting the official site.",
        "documents": [
            {
                "name": document,
                "category": classify_document(document),
                "priority": "high" if index < 3 else "standard",
            }
            for index, document in enumerate(documents)
        ],
    }


def build_scheme_assessment(scheme, profile):
    eligible, reasons = scheme_matches_profile(scheme, profile)
    tracker = build_document_tracker(scheme)

    possible_checks = 6
    passed_checks = possible_checks - len(reasons)
    match_score = max(0, min(100, int((passed_checks / possible_checks) * 100)))

    if eligible and tracker["documents"]:
        readiness = "ready-to-apply"
    elif eligible:
        readiness = "eligible"
    elif tracker["documents"]:
        readiness = "needs-review"
    else:
        readiness = "not-ready"

    return {
        "eligible": eligible,
        "match_score": match_score,
        "reasons": reasons,
        "readiness": readiness,
        "document_tracker": tracker,
        "scheme": scheme,
    }


def build_profile_report(profile):
    assessments = []

    for scheme in Scheme.objects.filter(is_active=True):
        assessment = build_scheme_assessment(scheme, profile)
        assessments.append(assessment)

    assessments.sort(key=lambda item: (item["eligible"], item["match_score"], item["scheme"].is_recommended), reverse=True)
    return assessments


def assistant_reply(message, profile, assessments):
    normalized_message = message.strip().lower()
    top_match = assessments[0] if assessments else None
    matched_schemes = [item for item in assessments if item["eligible"]]

    if any(keyword in normalized_message for keyword in ["document", "paper", "prepare", "requirement"]):
        if top_match:
            return {
                "reply": f"For {top_match['scheme'].name}, bring: {', '.join(doc['name'] for doc in top_match['document_tracker']['documents'])}.",
                "suggested_scheme": top_match,
            }
        return {
            "reply": "Share your profile so I can generate the exact document checklist.",
            "suggested_scheme": None,
        }

    if any(keyword in normalized_message for keyword in ["eligible", "eligibility", "match", "qualify"]):
        if matched_schemes:
            best = matched_schemes[0]
            return {
                "reply": f"You are eligible for {best['scheme'].name}. Match score: {best['match_score']}%.",
                "suggested_scheme": best,
            }
        return {
            "reply": "I do not see a direct scheme match yet. Try updating age, income, occupation, or category.",
            "suggested_scheme": None,
        }

    if any(keyword in normalized_message for keyword in ["recommend", "suggest", "best", "which scheme"]):
        if assessments:
            best = assessments[0]
            return {
                "reply": f"The strongest recommendation is {best['scheme'].name} with a {best['match_score']}% match.",
                "suggested_scheme": best,
            }

    if profile:
        if top_match:
            return {
                "reply": f"Based on your profile, {top_match['scheme'].name} looks like the best starting point. I can also show the documents you need.",
                "suggested_scheme": top_match,
            }

    return {
        "reply": "Ask me about eligibility, required documents, or which schemes fit your profile.",
        "suggested_scheme": top_match,
    }


def _summarize_assessments(assessments):
    return [
        {
            "name": item["scheme"].name,
            "match_score": item["match_score"],
            "eligible": item["eligible"],
            "readiness": item["readiness"],
            "reasons": item["reasons"],
            "documents": [document["name"] for document in item["document_tracker"]["documents"]],
        }
        for item in assessments[:5]
    ]


def _extract_json_or_text(raw_text):
    text = (raw_text or "").strip()
    if text.startswith("```"):
        text = text.strip("`")
        if text.lower().startswith("json"):
            text = text[4:].strip()

    try:
        parsed = json.loads(text)
        if isinstance(parsed, dict):
            return parsed.get("reply") or parsed.get("answer") or text
        return text
    except json.JSONDecodeError:
        return text


def generate_llm_reply(message, profile, assessments):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return None

    prompt_payload = {
        "question": message,
        "profile": profile,
        "top_schemes": _summarize_assessments(assessments),
    }

    payload = {
        "contents": [
            {
                "parts": [
                    {
                        "text": (
                            "You are Sahayak, a government-scheme assistant. "
                            "Answer briefly, clearly, and politely. "
                            "Use the provided scheme rankings and document list. "
                            "Prefer JSON with key 'reply', but plain text is also acceptable.\n\n"
                            f"DATA: {json.dumps(prompt_payload)}"
                        )
                    }
                ]
            }
        ],
        "generationConfig": {
            "temperature": 0.3,
        },
    }

    candidate_models = []
    configured_model = os.getenv("GEMINI_MODEL")
    for model_name in [configured_model, "gemini-3-flash-preview", "gemini-2.5-flash", "gemini-1.5-flash"]:
        if model_name and model_name not in candidate_models:
            candidate_models.append(model_name)

    for model in candidate_models:
        encoded_model = urllib.parse.quote(model, safe="")
        request = urllib.request.Request(
            f"https://generativelanguage.googleapis.com/v1beta/models/{encoded_model}:generateContent?key={api_key}",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )

        try:
            with urllib.request.urlopen(request, timeout=20) as response:
                response_data = json.loads(response.read().decode("utf-8"))
                content = response_data["candidates"][0]["content"]["parts"][0]["text"]
                reply_text = _extract_json_or_text(content)
                return {
                    "reply": reply_text or "Here is the best available guidance.",
                    "follow_up": "",
                    "suggested_scheme": assessments[0] if assessments else None,
                    "model_used": model,
                }
        except (urllib.error.URLError, urllib.error.HTTPError, KeyError, json.JSONDecodeError, TimeoutError, socket.timeout, socket.error):
            continue

    return None