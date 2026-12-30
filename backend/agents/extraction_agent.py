
import os
import json
import time

from google import genai
from dotenv import load_dotenv

from backend.schemas import Point, Deliverable


load_dotenv()

client = genai.Client(
    api_key=os.getenv("GEMINI_API_KEY")
)


SUBJECTIVE_WORDS = {
    "modern",
    "beautiful",
    "attractive",
    "professional",
    "elegant",
    "creative",
    "simple",
    "user-friendly"
}


def extraction_agent(state: dict) -> dict:
    request_text = state["request_text"]

    prompt = f"""
You are the extraction agent for BriefReady.

Extract ONLY objectively stated requirements from the client's request.

Return valid JSON with exactly these keys:
- summary
- points
- deliverables

Rules:
1. Summary must be 1-2 sentences.
2. Points must contain ONLY confirmed information.
3. Never invent or assume requirements.
4. Every point must have:
   id, label, category, text, quote, reason.
5. Label must always be "confirmed".
6. Quote must be an exact substring from the request.
7. Reason must always be null.
8. Category must be one of:
   feature, deliverable, deadline, budget,
   content, design, technical, other.
9. Every deliverable must contain exactly:
   - id (example: d1)
   - text (name of the deliverable)
   - point_id (ID of a confirmed point)

   Example:
   {{
       "id": "d1",
       "text": "Website",
       "point_id": "p1"
   }}

10. Never use "name" instead of "text".
11. Every deliverable must reference a valid confirmed point.
12. If nothing is found, return empty arrays.
13. Return JSON only.

Client request:
{request_text}
"""

    # Retry Gemini once if it temporarily fails.
    for attempt in range(3):
        try:
            response = client.models.generate_content(
                model="gemini-3.5-flash-lite",
                contents=prompt,
                config={"response_mime_type": "application/json"}
            )
            break

        except Exception:
            if attempt == 2:
                raise

            wait_time = 2 ** (attempt + 1)

            print(f"Gemini unavailable. Retrying in {wait_time} seconds...")
            time.sleep(wait_time)

    result = json.loads(response.text)

    points = []

    for p in result["points"]:
        point = Point.model_validate(p)

        # Remove subjective descriptions from website requirements.
        words = point.quote.lower().split() if point.quote else []

        if any(word.strip(".,!?") in SUBJECTIVE_WORDS for word in words):
            if "website" in words:
                point.quote = "website"
                point.text = "Website for the business"
                point.category = "deliverable"
            else:
                continue

        if point.label != "confirmed":
            raise ValueError(
                "Extraction agent can only return confirmed points"
            )

        if not point.quote or point.quote not in request_text:
            raise ValueError(
                "Point quote must exist exactly in the client request"
            )

        points.append(point)

    deliverables = [
        Deliverable.model_validate(d)
        for d in result["deliverables"]
    ]

    point_ids = {point.id for point in points}

    deliverables = [
        deliverable
        for deliverable in deliverables
        if deliverable.point_id in point_ids
    ]

    return {
        "summary": result["summary"],
        "points": [p.model_dump() for p in points],
        "deliverables": [d.model_dump() for d in deliverables]
    }
