
import os
import json

from google import genai
from dotenv import load_dotenv
from backend.schemas import Point, Question

load_dotenv()

client = genai.Client(
    api_key=os.getenv("GEMINI_API_KEY")
)


def analysis_agent(state: dict) -> dict:
    request_text = state["request_text"]

    existing_points = [
        Point.model_validate(point)
        for point in state.get("points", [])
    ]

    prompt = f"""
You are the analysis agent for BriefReady.

Analyze the client's project request and identify
unclear and missing requirements.

CLIENT REQUEST:
{request_text}

ALREADY EXTRACTED CONFIRMED POINTS:
{json.dumps([p.model_dump() for p in existing_points])}

Return valid JSON with exactly two keys:
- points
- questions

RULES:

1. Return ONLY new unclear and missing points.
2. Do not repeat or modify confirmed points.
3. Use label "unclear" when something is mentioned
   but its meaning needs clarification.
4. Use label "missing" when important information
   has not been provided.
5. Never invent facts.
6. Every point must contain:
   id, label, category, text, quote, reason.
7. Categories must be one of:
   feature, deliverable, deadline, budget,
   content, design, technical, other.
8. For unclear points, quote must be an exact substring
   from the client request.
9. For missing points, quote must be null.
10. Every unclear or missing point must have a reason.
11. Point IDs must start from p{len(existing_points) + 1}.
12. Every question must contain:
    id, text, point_id.
13. Every question must reference an unclear or missing point.
14. Ask clear, specific questions that help the client
    clarify their requirements.
15. Do not create unnecessary questions.
16. If no unclear or missing requirements exist,
    return empty arrays.
17. Return JSON only. No Markdown or explanations.
18. Do not classify subjective or ambiguous descriptions
    as confirmed requirements.

19. Examples include:
    modern, attractive, beautiful, professional,
    user-friendly, simple, creative and elegant.

20. If a requirement uses subjective language without
    a measurable or clearly defined meaning, do not
    include it in confirmed points. Leave it for
    the analysis agent to classify as unclear.
    SUBJECTIVE REQUIREMENT HANDLING:

If a client uses a subjective adjective to describe a
requirement, separate the objective requirement from
the subjective description.

Example:
Client: "I need a modern website."

Correct extraction:
{{
  "id": "p1",
  "label": "confirmed",
  "category": "feature",
  "text": "Website for the business",
  "quote": "website",
  "reason": null
}}

Do NOT extract "modern" as a confirmed requirement.

The analysis agent will identify "modern" as unclear.

Other examples of subjective terms:
beautiful, attractive, professional, elegant,
creative, simple, user-friendly.

Never classify these subjective descriptions as
confirmed unless the client defines them clearly.
"""

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt,
        config={
            "response_mime_type": "application/json"
        }
    )

    result = json.loads(response.text)

    new_points = [
        Point.model_validate(point)
        for point in result["points"]
    ]

    questions = [
        Question.model_validate(question)
        for question in result["questions"]
    ]

    existing_ids = {point.id for point in existing_points}

    for point in new_points:
        if point.label not in ["unclear", "missing"]:
            raise ValueError(
                "Analysis agent can only return unclear or missing points"
            )

        if point.id in existing_ids:
            raise ValueError("Duplicate point ID")

        if point.label == "unclear":
            if not point.quote or point.quote not in request_text:
                raise ValueError("Invalid quote in unclear point")

        if point.label == "missing" and point.quote is not None:
            raise ValueError("Missing points must have a null quote")

        if not point.reason:
            raise ValueError("Unclear and missing points need a reason")

    valid_question_ids = {point.id for point in new_points}

    for question in questions:
        if question.point_id not in valid_question_ids:
            raise ValueError(
                "Question references an invalid point_id"
            )

    all_points = existing_points + new_points

    return {
        "points": [point.model_dump() for point in all_points],
        "questions": [question.model_dump() for question in questions]
    }
