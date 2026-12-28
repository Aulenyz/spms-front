import {useMemo} from "react";

import {CompetencySheet, QualitativeLevelLabel, SheetCell} from "../../../domain/model/course/CompetencyGrades.ts";
import {cellResult, effectiveScore, formatScore, studentFullName} from "./gradeUtils.ts";
import {ROW_HEIGHT, TABLE, TD, TD_STICKY, TH, TH_ROW, TH_STICKY, VIEWPORT_HEIGHT} from "./gradeStyles.ts";
import {useVirtualRows} from "./useVirtualRows.ts";

const ResultMark = ({result}: { result: ReturnType<typeof cellResult> }) => {
    if (result === "NONE") return null;
    const passed = result === "PASSED";
    return (
        <span className={passed ? "text-status-success" : "text-status-danger"}>
            <i className={`fa ${passed ? "fa-check" : "fa-xmark"}`} aria-hidden="true"/>
            <span className="sr-only">{passed ? "Aprobada" : "Reprobada"}</span>
        </span>
    );
};

const Cell = ({cell, scheme}: { cell?: SheetCell; scheme: CompetencySheet["scheme"] }) => {
    if (!cell || (cell.score == null && !cell.level && !cell.notEvaluated)) {
        return <span className="text-fg-muted" aria-label="Sin nota">-</span>;
    }
    if (cell.notEvaluated) {
        return <span className="detail-badge" title="No evaluado">NE</span>;
    }
    if (cell.level) {
        return (
            <span className="font-semibold text-fg" title={QualitativeLevelLabel[cell.level]}>
                <span aria-hidden="true">{cell.level}</span><span className="sr-only">{QualitativeLevelLabel[cell.level]}</span>
            </span>
        );
    }
    const effective = effectiveScore(cell, scheme);
    const result = cellResult(effective, scheme.minPassing);
    const color = result === "FAILED" ? "text-status-danger" : "text-fg";
    return (
        <span className="inline-flex items-center gap-2 tabular-nums">
            <span className={`font-semibold ${result === "FAILED" ? "text-status-danger" : ""}`}>{formatScore(cell.score)}</span>
            {cell.recoveryScore != null && (
                <span className={`rounded-full bg-status-info-soft px-2 text-xs font-semibold ${color}`} title="Nota de recuperación">
                    RP {formatScore(cell.recoveryScore)}
                </span>
            )}
            <ResultMark result={result}/>
        </span>
    );
};

/** Matriz estudiante x CE de una materia en un período (solo lectura); virtualiza las filas si hay muchas. */
export const GradeMatrix = ({sheet}: { sheet: CompetencySheet }) => {
    const {students, competencies, scheme} = sheet;
    const cellsByStudent = useMemo(() => new Map(students.map((student) =>
        [student.enrollmentId, new Map(student.grades.map((cell) => [cell.competencyId, cell]))])), [students]);
    const windowing = useVirtualRows(students.length, {rowHeight: ROW_HEIGHT, viewportHeight: VIEWPORT_HEIGHT});
    const visible = students.slice(windowing.start, windowing.end);
    const qualitative = scheme.formulaType === "QUALITATIVE";
    const columns = competencies.length + (qualitative ? 1 : 2);

    return (
        <div className="relative overflow-auto rounded-lg border border-line" style={{maxHeight: VIEWPORT_HEIGHT}}
             role="region" aria-label={`Calificaciones de ${sheet.subject.name}, ${sheet.period.name}`} tabIndex={0}
             onScroll={windowing.onScroll}>
            <table className={TABLE} aria-rowcount={students.length + 1}>
                <caption className="sr-only">
                    Notas por competencia de {sheet.subject.name} en {sheet.period.name}.{!qualitative && ` Nota mínima para aprobar: ${formatScore(scheme.minPassing) || "no definida"}.`}
                </caption>
                <thead>
                <tr aria-rowindex={1}>
                    <th scope="col" className={`${TH} ${TH_STICKY} min-w-[14rem]`}>Estudiante</th>
                    {competencies.map((competency) => (
                        <th key={competency.id} scope="col" className={`${TH} text-center`} title={competency.description}>
                            {competency.isDefault ? "General" : competency.code}
                            {!qualitative && !competency.isDefault && competency.weightGroup != null && (
                                <span className="block font-normal">Grupo {competency.weightGroup}</span>
                            )}
                        </th>
                    ))}
                    {!qualitative && <th scope="col" className={`${TH} text-center`}>Resultado</th>}
                </tr>
                </thead>
                <tbody>
                {windowing.padTop > 0 && <tr aria-hidden="true" style={{height: windowing.padTop}}><td colSpan={columns} className="!p-0"/></tr>}
                {visible.map((student, offset) => {
                    const cells = cellsByStudent.get(student.enrollmentId);
                    const failed = competencies.filter((competency) => {
                        const score = effectiveScore(cells?.get(competency.id), scheme);
                        return cellResult(score, scheme.minPassing) === "FAILED";
                    }).length;
                    const graded = competencies.some((competency) => effectiveScore(cells?.get(competency.id), scheme) != null);
                    return (
                        <tr key={student.enrollmentId} aria-rowindex={windowing.start + offset + 2} style={{height: ROW_HEIGHT}}>
                            <th scope="row" className={`${TD} ${TD_STICKY} ${TH_ROW} text-left`}>
                                <strong className="block max-w-[16rem] truncate">{studentFullName(student)}</strong>
                                {student.document && <span className="block text-xs font-normal text-fg-muted">{student.document}</span>}
                            </th>
                            {competencies.map((competency) => (
                                <td key={competency.id} className={`${TD} text-center`}>
                                    <Cell cell={cells?.get(competency.id)} scheme={scheme}/>
                                </td>
                            ))}
                            {!qualitative && (
                                <td className={`${TD} text-center text-xs`}>
                                    {scheme.minPassing == null ? "-" : failed > 0
                                        ? <span className="font-semibold text-status-danger">{failed} {failed === 1 ? "CE reprobada" : "CE reprobadas"}</span>
                                        : graded
                                            ? <span className="text-status-success">Sin reprobadas</span>
                                            : <span className="text-fg-muted">Sin notas</span>}
                                </td>
                            )}
                        </tr>
                    );
                })}
                {windowing.padBottom > 0 && <tr aria-hidden="true" style={{height: windowing.padBottom}}><td colSpan={columns} className="!p-0"/></tr>}
                </tbody>
            </table>
        </div>
    );
};
