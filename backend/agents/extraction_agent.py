
import os
import json
from google import genai
from dotenv import load_dotenv
from backend.schemas import Point, Deliverable
load_dotenv()

client = genai.Client(
    api_key=os.getenv("GEMINI_API_KEY")
)


def extraction_agent(state: dict) -> dict:
    request_text = state["request_text"]

    prompt = f"""
You are the extraction agent for BriefReady.

Analyze the client's project request.

Extract ONLY information explicitly stated by the client.

Return valid JSON with exactly these keys:
- summary
- points
- deliverables

Rules:
1. summary must be 1-2 sentences.
2. points must contain ONLY confirmed information.
3. Never invent or assume requirements.
4. Every point must have:
   id, label, category, text, quote, reason.
5. label must always be "confirmed".
6. quote must be an exact substring from the client's request.
7. reason must always be null.
8. category must be one of:
   feature, deliverable, deadline, budget,
   content, design, technical, other.
9. deliverables must contain:
   id, text, point_id.
10. Every deliverable must reference a valid confirmed point.
11. If nothing is found, return empty arrays.
12. Do not include Markdown or explanations.

Client request:
{request_text}

Return JSON only.
"""

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt,
        config={
            "response_mime_type": "application/json"
        }
    )

    result = json.loads(response.text)
    points = [Point.model_validate(p) for p in result["points"]]
    deliverables = [
    Deliverable.model_validate(d)
    for d in result["deliverables"]
]

    point_ids = {point.id for point in points}
    for point in points:
        if point.label != "confirmed":
            raise ValueError("Extraction agent can only return confirmed points")

    if not point.quote or point.quote not in request_text:
        raise ValueError("Point quote must exist exactly in the client request")

    for deliverable in deliverables:
        if deliverable.point_id not in point_ids:
            raise ValueError("Deliverable references an invalid point_id")


    return {
        "summary": result["summary"],
        "points": result["points"],
        "deliverables": result["deliverables"]
    }
