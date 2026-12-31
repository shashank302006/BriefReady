from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from backend.schemas import AnalyzeRequest, AnalyzeResponse
from backend.graph import brief_graph
from fastapi.middleware.cors import CORSMiddleware
app = FastAPI(title="BriefReady API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "https://briefready-gamma-ecru.vercel.app",
        "https://brief-ready-nu-nine.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": exc.detail
        }
    )
@app.get("/api/health")
def health_check():
    return {"status": "ok"}



@app.post("/api/analyze", response_model=AnalyzeResponse)
def analyze_request(request: AnalyzeRequest):

    if not request.request_text.strip():
        raise HTTPException(
            status_code=400,
            detail={
                "code": "EMPTY_REQUEST",
                "message": "Please paste a client request first."
            }
        )

    if len(request.request_text) > 10000:
        raise HTTPException(
            status_code=400,
            detail={
                "code": "REQUEST_TOO_LONG",
                "message": "This request is too long. Please shorten it."
            }
        )

    try:
        result = brief_graph.invoke({
            "request_text": request.request_text
        })

        return AnalyzeResponse(
            summary=result["summary"],
            points=result["points"],
            deliverables=result["deliverables"],
            questions=result["questions"]
        )

    except Exception as e:
        print("AI processing error:", str(e))

        raise HTTPException(
            status_code=502,
            detail={
                "code": "AI_FAILED",
                "message": "We couldn't analyze this request. Please try again."
            }
        )


    if len(request.request_text) > 10000:
        raise HTTPException(
        status_code=400,
        detail={
            "code": "REQUEST_TOO_LONG",
            "message": "This request is too long. Please shorten it."
        }
    )

    return AnalyzeResponse(
        summary="The client wants a portfolio website with a photo gallery by 20 January.",
        points=[
            {
                "id": "p1",
                "label": "confirmed",
                "category": "feature",
                "text": "Photo gallery",
                "quote": "with a photo gallery",
                "reason": None
            },
            {
                "id": "p2",
                "label": "confirmed",
                "category": "deadline",
                "text": "Finish by 20 January",
                "quote": "by 20 January",
                "reason": None
            },
            {
                "id": "p3",
                "label": "unclear",
                "category": "design",
                "text": "Modern look",
                "quote": "modern",
                "reason": "People understand modern differently."
            },
            {
                "id": "p4",
                "label": "missing",
                "category": "content",
                "text": "Who sends the photos",
                "quote": None,
                "reason": "The gallery needs photos."
            }
        ],
        deliverables=[
            {
                "id": "d1",
                "text": "Photo gallery page",
                "point_id": "p1"
            }
        ],
        questions=[
            {
                "id": "q1",
                "text": "Can you share two or three websites that look modern to you?",
                "point_id": "p3"
            },
            {
                "id": "q2",
                "text": "Who will send the photos, and by when?",
                "point_id": "p4"
            }
        ]
    )
