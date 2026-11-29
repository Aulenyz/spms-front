import {useQuery} from "@tanstack/react-query";
import {AcademicCatalogService} from "../../services/academic/AcademicCatalogService.ts";

const catalog = AcademicCatalogService.instance;
const HOUR = 60 * 60 * 1000;

/** Los catálogos casi nunca cambian: se conservan una hora. */
export const useEducationLevels = () => useQuery({
    queryKey: ["academic", "education-levels"],
    queryFn: ({signal}) => catalog.withSignal(signal).educationLevels(),
    staleTime: HOUR,
});

export const useGradeLevels = () => useQuery({
    queryKey: ["academic", "grade-levels"],
    queryFn: ({signal}) => catalog.withSignal(signal).gradeLevels(),
    staleTime: HOUR,
});

export const useShifts = () => useQuery({
    queryKey: ["academic", "shifts"],
    queryFn: ({signal}) => catalog.withSignal(signal).shifts(),
    staleTime: HOUR,
});
