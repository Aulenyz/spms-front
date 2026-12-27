import {useState} from "react";
import {useQuery} from "@tanstack/react-query";

import {queryKeys} from "../../app/query/queryKeys.ts";
import {LeftModal} from "../../components/shared/LeftModal.tsx";
import {ExportExcelButton} from "../../components/ui/data/ExportExcelButton.tsx";
import {CourseService} from "../../services/course/CourseService.ts";
import {fileNameOf} from "./scheduleExport.ts";

const courseService = CourseService.instance;

type Props = {
    courseId: string;
    studentId: number;
    studentName: string;
    /** Inicial no entrega boletín de notas sino un informe de evaluación. */
    initialLevel: boolean;
    onClose: VoidFunction;
};

/** Boletín (o Informe de Evaluación) y Registro de Grado de un estudiante del curso, en Excel. */
export const StudentDocumentsModal = ({courseId, studentId, studentName, initialLevel, onClose}: Props) => {
    const [periodId, setPeriodId] = useState("");
    const periodsQuery = useQuery({
        queryKey: [...queryKeys.courses.all, "evaluation-periods", courseId],
        queryFn: () => courseService.evaluationPeriods(courseId),
        meta: {errorMessage: "No se pudieron cargar los períodos de evaluación."},
    });
    const periods = periodsQuery.data ?? [];
    const report = initialLevel ? "Informe de Evaluación" : "Boletín";
    const period = periods.find((item) => String(item.id) === periodId);
    const student = fileNameOf(studentName);

    return (
        <LeftModal title="Documentos del estudiante" isOpen onClose={onClose}>
            <div className="space-y-5">
                <p className="font-semibold text-fg">{studentName}</p>

                <section className="space-y-3">
                    <h3 className="text-sm font-bold text-fg">{report}</h3>
                    <label className="block text-xs font-semibold text-fg-secondary">
                        <span className="mb-1 block">Período</span>
                        <select className="select select-sm w-full" value={periodId} onChange={(event) => setPeriodId(event.target.value)}>
                            <option value="">Todo el año escolar</option>
                            {periods.map((item) => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}
                        </select>
                    </label>
                    <ExportExcelButton label={`Descargar ${report}`}
                                       fileName={`${initialLevel ? "informe" : "boletin"}-${student}${period ? `-${fileNameOf(period.code)}` : ""}`}
                                       fetchFile={() => courseService.exportReportCard(courseId, studentId, period?.id)}/>
                </section>

                <section className="space-y-3 border-t border-line pt-4">
                    <h3 className="text-sm font-bold text-fg">Registro de Grado</h3>
                    <p className="text-sm text-fg-secondary">Datos del estudiante y sus tutores, resultados y asistencia por mes.</p>
                    <ExportExcelButton label="Descargar Registro de Grado" fileName={`registro-grado-${student}`}
                                       fetchFile={() => courseService.exportGradeRegister(courseId, studentId)}/>
                </section>

                <p className="text-xs text-fg-muted">Los documentos solo incluyen las notas publicadas.</p>
            </div>
        </LeftModal>
    );
};
