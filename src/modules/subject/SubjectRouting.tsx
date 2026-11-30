import {Navigate, Route, Routes} from "react-router-dom";
import {lazyPage} from "../../app/routing/lazyPage.ts";

const ListSubjectPage = lazyPage(() => import("./ListSubjectPage.tsx"), "ListSubjectPage");

const SubjectCompetenciesPage = lazyPage(() => import("./competencies/SubjectCompetenciesPage.tsx"), "SubjectCompetenciesPage");

export const SubjectRouting = () => {
    return (
        <Routes>
            <Route path="list" element={<ListSubjectPage/>}/>
            <Route path=":id/competencies" element={<SubjectCompetenciesPage/>}/>
            <Route path="*" element={<Navigate to="/subjects/list" replace/>}/>
        </Routes>
    );
};

