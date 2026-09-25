"""
call_script_generator.py

Generates a spoken retention call script (bullet talking points, not prose)
using the same Groq LLM infrastructure and APPROVED_OFFERS guardrail as
llm_email_generator.py.

Design principle: both generators share the SAME approved-offers list and
the SAME system-prompt discipline — they diverge only in output format
(email JSON vs. plain talking-point bullets). This prevents the two
prompts from drifting independently and offering inconsistent things
to the customer.
"""

import os
import json
from openai import OpenAI

# ─── Import the canonical approved-offers list from the email generator ───────
# This is the single source of truth — both generators pull from here so
# they can never drift apart and make inconsistent promises.
from llm_email_generator import APPROVED_OFFERS, clean_all_placeholders


SYSTEM_PROMPT = """You are a customer retention specialist trainer writing a call script
for a telecom customer service representative at Neural Nexus Telecom.

Rules:
1. Use only offers from this approved list:
{offers}

2. Write exactly 5 concise bullet points.
3. Each bullet must start with "•".
4. Each bullet must be a sentence the representative can say naturally.
5. Mention the customer's specific risk factors from the provided context.
6. Use a warm, helpful, non-pushy tone.
7. You may mention relevant approved offers, but never invent an offer, discount, price, or promise.
8. Refer to the company as "Neural Nexus Telecom".
9. Refer to the representative as "your dedicated retention representative".
10. Do not use placeholders.
11. Return ONLY the 5 bullet points. Do not provide explanations, reasoning, JSON, or headers.

Approved offers:
{offers}
"""

USER_PROMPT_TEMPLATE = """Customer context for this call:
- Customer name: {customer_name}
- Churn probability: {churn_probability}
- Risk tier: {risk_tier}
- Customer segment: {segment_name} ({segment_description})
- Top reasons this customer may be at risk:
{factors}

Write exactly 5 concise bullet points that the representative can use during this retention call.
"""


def _build_user_prompt(context: dict) -> str:
    factors_lines = []

    for f in context["explanation"]["top_factors"]:
        direction = "increasing" if f["impact"] > 0 else "reducing"
        factors_lines.append(
            f"  - {f['business_meaning']} ({direction} risk)"
        )

    return USER_PROMPT_TEMPLATE.format(
        customer_name=context.get("customer_name", "Valued Customer"),
        churn_probability=context["prediction"]["churn_probability"],
        risk_tier=context["prediction"]["risk_tier"],
        segment_name=context["segment"]["name"],
        segment_description=context["segment"]["description"],
        factors="\n".join(factors_lines),
    )


def _clean_placeholders(text: str, name: str) -> str:
    if not text:
        return text
    first_name = name.split()[0] if name else "Valued Customer"
    full_name = name if name else "Valued Customer"

    replacements = {
        "[Your Name]": "your account representative",
        "[My Name]": "your account representative",
        "[Rep Name]": "your account representative",
        "[Representative Name]": "your account representative",
        "[Representative]": "your account representative",
        "[Company Name]": "Neural Nexus Telecom",
        "[Company]": "Neural Nexus Telecom",
        "[Telecom Company]": "Neural Nexus Telecom",
        "[Customer Name]": full_name,
        "[Customer's Name]": full_name + "'s",
        "[Customer]": full_name,
        "[Name]": first_name,
    }

    for placeholder, replacement in replacements.items():
        text = text.replace(placeholder, replacement)

    return text


def generate_call_script(context: dict, model: str = None) -> str:
    """
    context: output of mock_shap_data.get_full_customer_context()

    Returns: a plain string of bullet-point talking points (• prefixed lines).
    """
    if model is None:
        model = os.environ.get("GROQ_MODEL", "openai/gpt-oss-120b")
    api_key = os.environ.get("GROQ_API_KEY")
    if not api_key:
        raise RuntimeError(
            "GROQ_API_KEY environment variable not set. "
            "Get a key from https://console.groq.com and set it before calling this function."
        )

    client = OpenAI(
        api_key=api_key,
        base_url="https://api.groq.com/openai/v1",
    )

    system_prompt = SYSTEM_PROMPT.format(
        offers="\n".join(f"- {o}" for o in APPROVED_OFFERS)
    )
    user_prompt = _build_user_prompt(context)

    response = client.chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.3,
        max_tokens=1000,
    )

    message = response.choices[0].message
    raw_output = message.content

    if raw_output is None:
        raise ValueError(
            f"Groq returned no text content. "
            f"Response: {response}"
        )

    raw_output = raw_output.strip()

    # Strip accidental markdown fences
    if raw_output.startswith("```"):
        raw_output = raw_output.strip("`").strip()

        if raw_output.startswith("text"):
            raw_output = raw_output[4:].strip()
        elif raw_output.startswith("plain"):
            raw_output = raw_output[5:].strip()

    if not raw_output:
        raise ValueError(
            f"Groq returned an empty call script. Response: {response}"
        )

    c_name = context.get("customer_name")
    raw_output = clean_all_placeholders(raw_output, c_name)

    return raw_output


if __name__ == "__main__":
    from mock_shap_data import get_full_customer_context
    context = get_full_customer_context("CUST-1042")
    print("Customer context:")
    print(json.dumps(context, indent=2))
    print("\nGenerating call script...")
    script = generate_call_script(context)
    print(f"\n{script}")
