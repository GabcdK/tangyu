interface Option {
    text: string;
    point: number;
}

interface CommonQuestion {
    title: string;
    options: Option[];
    capacity_category?: string;
    symptom?: string;
    factor?: string;
    dimension?: string;
    type?: string;
}

export type Path =
    | "sas"
    | "sds"
    | "scl90"
    | "hamd"
    | "epq_rsc"
    | "y_bocs"
    | "ept"
    | "16pf"
    | "neo_pi_r"
    | "h_sds";

// Simplifying ValueTypes and other detailed type maps for brevity unless strictly needed.
// If needed, we can expand them. For Generic Questionnaire, Common types usually suffice.

export interface Tag {
    info: string[] | null;
    normal: string[] | null;
    warning: string[] | null;
    error: string[] | null;
}

export type ResultStatus = "normal" | "mild" | "moderate" | "major";

export type Integer = "ROUND" | "FLOOR" | "CEIL";

export interface FormulaMode {
    operational_rule: { multiply: number } | { divide: number };
    integer?: Integer;
}

export interface InterpretationItem {
    range: [number, number];
    description: string;
    advice?: string[];
    symptom?: string[];
    status: ResultStatus;
}

export type CommonInterpretation = InterpretationItem[];

export type Texts = (string | { text: string; type: string; href?: string })[][];

export interface ScaleData {
    name: string;
    abbreviation?: string;
    instruction?: Texts;
    questions: CommonQuestion[];
    interpretation: CommonInterpretation;
    introduction?: Texts;
    references?: string[];
    warning?: string;
    formula_mode?: FormulaMode;
    idea?: string[] | null;
}

export type ComparisonOperator = "L" | "LE" | "G" | "GE";

export interface ComparisonArg {
    value: number;
    operator: ComparisonOperator;
}
