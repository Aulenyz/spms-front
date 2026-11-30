export const competencyKeys = {
    all: ["curriculum", "competencies"] as const,
    list: (subjectId: string | number, gradeLevelId: number | null) => ["curriculum", "competencies", subjectId, gradeLevelId] as const,
    fundamental: ["curriculum", "fundamental-competencies"] as const,
};
