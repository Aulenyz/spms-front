import {DetailSection} from "../../../components/ui/detail/DetailSection.tsx";
import {InfoList} from "../../../components/ui/detail/InfoList.tsx";
import {InitialConditionLabel, Student} from "../../../domain/student/Student.ts";
import {formatDate} from "../../../domain/billing/Invoice.ts";
import {Gender, Genders} from "../../../domain/model/user/user.ts";

/** Pestaña "Ficha": datos, acta y RNE y, para quien tiene permiso, salud y emergencia. */
export const StudentFileSummary = ({student}: {student: Student}) => {
    const {health} = student;
    return (
        <div className="space-y-6">
            <DetailSection title="Datos" description="Información personal del estudiante.">
                <InfoList items={[
                    {label: "Matrícula", value: student.document},
                    {label: "Género", value: Genders[student.gender as Gender] ?? student.gender},
                    {label: "Fecha de nacimiento", value: student.birthDate ? formatDate(student.birthDate) : undefined},
                    {label: "Condición inicial", value: student.initialCondition ? InitialConditionLabel[student.initialCondition] : undefined},
                ]}/>
            </DetailSection>
            <DetailSection title="Acta y RNE" description="Registro nacional del estudiante y datos del acta de nacimiento.">
                <InfoList items={[
                    {label: "RNE", value: student.rne},
                    {label: "Libro del acta", value: student.birthCertificateBook},
                    {label: "Folio del acta", value: student.birthCertificateFolio},
                ]} columns={3}/>
            </DetailSection>
            {health && (
                <DetailSection title="Salud y emergencia" description="Información sensible: no la compartas fuera de quienes la necesitan.">
                    <InfoList items={[
                        {label: "Tipo de sangre", value: health.bloodType},
                        {label: "Contacto de emergencia", value: health.emergencyContactName},
                        {label: "Parentesco", value: health.emergencyContactRelationship},
                        {label: "Teléfono de emergencia", value: health.emergencyContactPhone},
                        {label: "Alergias", value: health.allergies, full: true},
                        {label: "Medicamentos", value: health.medications, full: true},
                        {label: "Condiciones de salud", value: health.healthConditions, full: true},
                    ]}/>
                </DetailSection>
            )}
        </div>
    );
};
