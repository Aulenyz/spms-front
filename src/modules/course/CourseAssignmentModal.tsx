import {useEffect, useState} from "react";
import {toast} from "react-toastify";
import {LeftModal} from "../../components/shared/LeftModal.tsx";
import {SearchSelect} from "../../components/io/input/SearchSelect.tsx";
import {FormFooter} from "../../components/forms/FormFooter.tsx";
import {FormIntro} from "../../components/forms/FormIntro.tsx";
import {CourseAcademicAssignment} from "../../domain/model/course/Course.ts";
import {CourseAcademicAssignmentRequest, CourseService} from "../../services/course/CourseService.ts";
import {Subject} from "../../domain/model/course/Subject.ts";
import {TeacherOption} from "../../services/course/CourseTemplateService.ts";
import {apiErrorDetail} from "../../utils/apiError.ts";

const service = CourseService.instance;
type AssignmentForm = {uid?: string; subjectId: string; teacherId: string; subject?: Subject; teacher?: TeacherOption};
const validAssignment = (assignment: AssignmentForm) => Boolean(assignment.subjectId && assignment.teacherId);

export const CourseAssignmentModal = ({courseId, assignment, open, onClose, onSaved}: {
    courseId?: string | number;
    assignment?: CourseAcademicAssignment | null;
    open: boolean;
    onClose: () => void;
    onSaved: () => void;
}) => {
    const [form, setForm] = useState<AssignmentForm>(() => fromAssignment(assignment));
    const [saving, setSaving] = useState(false);

    useEffect(() => setForm(fromAssignment(assignment)), [assignment, open]);

    const save = async () => {
        if (!courseId || !validAssignment(form)) {
            toast.error("Selecciona la materia y el docente.");
            return;
        }
        setSaving(true);
        try {
            if (assignment?.id) await service.updateAcademicAssignment(courseId, assignment.id, toRequest(form));
            else await service.saveAcademicAssignment(courseId, toRequest(form));
            toast.success(assignment?.id ? "Asignación actualizada con éxito." : "Asignación agregada con éxito.");
            onSaved();
            onClose();
        } catch (error) {
            toast.error(apiErrorDetail(error, "No se pudo guardar la asignación."));
        } finally {
            setSaving(false);
        }
    };

    return <LeftModal title={assignment?.id ? "Cambiar docente" : "Agregar materia"} isOpen={open}
                      onClose={onClose} className="h-full w-[min(420px,100vw)]">
        <form noValidate className="flex h-full min-h-0 flex-col" onSubmit={(event) => {
            event.preventDefault();
            void save();
        }}>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-4">
                <FormIntro icon="fa-chalkboard-user">La materia y el docente que la imparte en este curso.</FormIntro>
                <AssignmentFields value={form} onChange={setForm}/>
            </div>
            <FormFooter onCancel={onClose} pending={saving} disabled={!validAssignment(form)}/>
        </form>
    </LeftModal>;
};

const AssignmentFields = ({value, onChange}: {value: AssignmentForm; onChange: (next: AssignmentForm) => void}) => {
    const [subjects, setSubjects] = useState<Subject[]>(value.subject ? [value.subject] : []);
    const [teachers, setTeachers] = useState<TeacherOption[]>(value.teacher ? [value.teacher] : []);
    useEffect(() => {
        if (value.subject) setSubjects((current) => current.some((item) => item.id === value.subject?.id) ? current : [value.subject!, ...current]);
        if (value.teacher) setTeachers((current) => current.some((item) => item.id === value.teacher?.id) ? current : [value.teacher!, ...current]);
    }, [value.subject, value.teacher]);

    return <>
        <label className="block">
            <span className="form-label">Materia<span aria-hidden="true">*</span></span>
            <SearchSelect text="Buscar materia" hasError={false} portal value={value.subjectId || undefined}
                          options={subjects.map((subject) => ({value: subject.id, description: `${subject.name}${subject.code ? ` · ${subject.code}` : ""}`}))}
                          onSearch={(term) => service.subjectOptions(term).then(setSubjects)}
                          onSelect={(selected) => onChange({...value, subjectId: selected?.toString() ?? "", subject: undefined})}
                          className="w-full"/>
        </label>
        <label className="block">
            <span className="form-label">Docente<span aria-hidden="true">*</span></span>
            <SearchSelect text="Buscar docente" hasError={false} portal value={value.teacherId || undefined}
                          options={teachers.map((teacher) => ({value: teacher.id, description: `${teacher.name} · ${teacher.email}`}))}
                          onSearch={(term) => service.teacherOptions(term).then(setTeachers)}
                          onSelect={(selected) => onChange({...value, teacherId: selected?.toString() ?? "", teacher: undefined})}
                          className="w-full"/>
        </label>
    </>;
};

const toRequest = (assignment: AssignmentForm): CourseAcademicAssignmentRequest => ({
    subjectId: Number(assignment.subjectId),
    teacherId: Number(assignment.teacherId),
});

const fromAssignment = (assignment?: CourseAcademicAssignment | null): AssignmentForm => ({
    subjectId: assignment?.subject?.id?.toString() ?? "",
    teacherId: assignment?.teacher?.id?.toString() ?? "",
    subject: assignment?.subject,
    teacher: assignment?.teacher ?? undefined,
});
