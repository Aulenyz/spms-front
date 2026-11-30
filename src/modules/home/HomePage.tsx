import {Suspense} from "react";
import {Dashboard} from "./Dashboard/Dashboard"
import {lazyPage} from "../../app/routing/lazyPage.ts";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";

const AcademicAlertsWidget = lazyPage(() => import("../attendance/AcademicAlertsWidget.tsx"), "AcademicAlertsWidget");

export const HomePage = () => {
    const {hasAuthority} = useAuthContext();
    return (
        <div className="space-y-6">
            <Dashboard/>
            {hasAuthority(AuthorityKey.ATTENDANCE_VIEW) && (
                <Suspense fallback={null}>
                    <AcademicAlertsWidget/>
                </Suspense>
            )}
        </div>
    )
}
