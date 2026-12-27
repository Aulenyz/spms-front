import {CourseAcademicAssignment} from "../../domain/model/course/Course.ts";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {PermittedLink} from "../../components/auth/PermittedLink.tsx";
import {buildScheduleGrid} from "./scheduleGrid.ts";
import {DayLabel} from "./template/schedule.ts";

/** Anchos mínimos: la hora cabe en una línea y los nombres no se cortan; si la pantalla es angosta, el horario se desliza. */
const TIME_COLUMN = 120;
const DAY_COLUMN = 130;

/**
 * Semana del curso: una fila por franja horaria y una columna por día, con cada materia en el mismo color que en el
 * horario exportado y el docente (con enlace a su detalle) en cada casilla.
 */
export const CourseWeekSchedule = ({assignments}: {assignments: CourseAcademicAssignment[]}) => {
    const grid = buildScheduleGrid(assignments);
    if (!grid) return null;
    const {days, rows} = grid;

    return (
        <div className="relative overflow-x-auto p-3 sm:p-4 lg:p-5">
            <table className="table-shell table-fixed" style={{minWidth: TIME_COLUMN + days.length * DAY_COLUMN}}>
                <caption className="sr-only">Horario semanal del curso</caption>
                <colgroup>
                    <col style={{width: TIME_COLUMN}}/>
                    {days.map((day) => <col key={day}/>)}
                </colgroup>
                <thead>
                <tr>
                    <th scope="col">Hora</th>
                    {days.map((day) => <th key={day} scope="col" className="text-center">{DayLabel[day]}</th>)}
                </tr>
                </thead>
                <tbody>
                {rows.map((row) => (
                    <tr key={row.time}>
                        <td className="whitespace-nowrap tabular-nums"><strong>{row.time}</strong></td>
                        {days.map((day) => {
                            const blocks = row.cells.get(day) ?? [];
                            return (
                                <td key={day} className="whitespace-normal !px-1.5 !py-1.5 align-top">
                                    <div className="flex flex-col gap-1.5">
                                        {blocks.map((block, index) => (
                                            <div key={`${block.assignment.id}-${index}`}
                                                 className="flex min-h-[64px] min-w-0 flex-col justify-center rounded-[10px] px-2.5 py-2"
                                                 style={{background: block.color.fill, borderLeft: `5px solid ${block.color.edge}`}}>
                                                <p className="break-words text-[13px] font-bold leading-tight [overflow-wrap:anywhere]" style={{color: "#111827"}}>{block.subject}</p>
                                                <p className="mt-0.5 break-words text-xs [overflow-wrap:anywhere]" style={{color: "#374151"}}>
                                                    {block.assignment.teacher
                                                        ? <PermittedLink authority={AuthorityKey.USER_DETAILS_VIEW} to={`/users/${block.assignment.teacher.id}`}
                                                                         className="hover:underline">{block.assignment.teacher.name}</PermittedLink>
                                                        : block.teacher}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </td>
                            );
                        })}
                    </tr>
                ))}
                </tbody>
            </table>
        </div>
    );
};
