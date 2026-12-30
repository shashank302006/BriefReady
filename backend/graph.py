
from typing import TypedDict

from langgraph.graph import StateGraph, START, END
from backend.agents.verification_agent import verification_agent
from backend.agents.extraction_agent import extraction_agent
from backend.agents.analysis_agent import analysis_agent


class BriefState(TypedDict):
    request_text: str
    summary: str
    points: list
    deliverables: list
    questions: list


def build_graph():
    graph = StateGraph(BriefState)

    graph.add_node("extraction_agent", extraction_agent)
    graph.add_node("analysis_agent", analysis_agent)
    graph.add_node("verification_agent", verification_agent)
    graph.add_edge(START, "extraction_agent")
    graph.add_edge("extraction_agent", "analysis_agent")
    graph.add_edge("analysis_agent", END)
    graph.add_edge(START, "extraction_agent")
    graph.add_edge("extraction_agent", "analysis_agent")
    graph.add_edge("analysis_agent", "verification_agent")
    graph.add_edge("verification_agent", END)
    return graph.compile()


brief_graph = build_graph()
