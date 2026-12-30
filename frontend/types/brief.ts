export type PointLabel = "confirmed" | "unclear" | "missing";

export type PointCategory =
  | "feature"
  | "deliverable"
  | "deadline"
  | "budget"
  | "content"
  | "design"
  | "technical"
  | "other";

export interface Point {
  id: string;
  label: PointLabel;
  category: PointCategory | string;
  text: string;
  quote: string | null;
  reason: string | null;
}

export interface Deliverable {
  id: string;
  text: string;
  point_id: string;
}

export interface Question {
  id: string;
  text: string;
  point_id: string;
}

export interface AnalysisResult {
  summary: string;
  points: Point[];
  deliverables: Deliverable[];
  questions: Question[];
}

export interface ApiErrorShape {
  error?: {
    code?: string;
    message?: string;
  };
}