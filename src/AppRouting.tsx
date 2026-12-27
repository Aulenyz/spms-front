import {Suspense} from "react";
import {Navigate, Route, Routes, useLocation} from "react-router-dom";
import {RequireAuthority} from "./components/auth/RequireAuthority.tsx";
import {AuthorityKey} from "./domain/model/user/authorities.ts";
import {lazyPage} from "./app/routing/lazyPage.ts";
import {RouteErrorBoundary} from "./app/routing/RouteErrorBoundary.tsx";
import {LoadingPage} from "./components/io/output/LoadingPage.tsx";
import {ErrorsLayout} from "./modules/errors/ErrorsLayout.tsx";

// Cada pantalla se descarga bajo demanda (code splitting por ruta).
const MainLayout = lazyPage(() => import("./modules/shared/main/MainLayout.tsx"), "MainLayout");
const AuthPage = lazyPage(() => import("./modules/auth/AuthPage"), "AuthPage");
const OAuthAuthorizePage = lazyPage(() => import("./modules/assistant/connector/OAuthAuthorizePage.tsx"), "OAuthAuthorizePage");
const HomeRouting = lazyPage(() => import("./modules/home/HomeRouting"), "HomeRouting");
const DashboardPage = lazyPage(() => import("./modules/home/Dashboard/Dashboard.tsx"), "Dashboard");
const AssistantDashboardPage = lazyPage(() => import("./modules/home/Dashboard/AssistantDashboard.tsx"), "AssistantDashboard");
const Error500 = lazyPage(() => import("./modules/errors/components/Error500.tsx"), "Error500");
const Error404 = lazyPage(() => import("./modules/errors/components/Error404.tsx"), "Error404");
const Error403 = lazyPage(() => import("./modules/errors/components/Error403.tsx"), "Error403");
const Error503 = lazyPage(() => import("./modules/errors/components/Error503.tsx"), "Error503");
const StudentRouting = lazyPage(() => import("./modules/student/StudentRouting.tsx"), "StudentRouting");
const EnrollmentRouting = lazyPage(() => import("./modules/student/enrollment/EnrollmentRouting.tsx"), "EnrollmentRouting");
const ReceiptRouting = lazyPage(() => import("./modules/billing/BillingRouting.tsx"), "ReceiptRouting");
const InvoiceRouting = lazyPage(() => import("./modules/billing/BillingRouting.tsx"), "InvoiceRouting");
const AccountRouting = lazyPage(() => import("./modules/billing/BillingRouting.tsx"), "AccountRouting");
const SpecializationRouting = lazyPage(() => import("./modules/specialization/SpecializationRouting.tsx"), "SpecializationRouting");
const UserListPage = lazyPage(() => import("./modules/user/UserListPage.tsx"), "UserListPage");
const UserOptionsPage = lazyPage(() => import("./modules/user/tabs/UserOptionsPage.tsx"), "UserOptionsPage");
const RoleListPage = lazyPage(() => import("./modules/user/role/RoleListPage.tsx"), "RoleListPage");
const AuthorityListPage = lazyPage(() => import("./modules/user/authority/AuthorityListPage.tsx"), "AuthorityListPage");
const ListCourseTemplatePage = lazyPage(() => import("./modules/course/template/ListCourseTemplatePage.tsx"), "ListCourseTemplatePage");
const CourseTemplateDetailsPage = lazyPage(() => import("./modules/course/template/CourseTemplateDetailsPage.tsx"), "CourseTemplateDetailsPage");
const SpecializationForm = lazyPage(() => import("./modules/specialization/create/SpecializationForm.tsx"), "SpecializationForm");
const UserInvitationListPage = lazyPage(() => import("./modules/user/invitation/UserInvitationListPage.tsx"), "UserInvitationListPage");
const UserDetailsPage = lazyPage(() => import("./modules/user/details/UserDetailsPage.tsx"), "UserDetailsPage");
const RoleDetailsPage = lazyPage(() => import("./modules/user/role/details/RoleDetailsPage.tsx"), "RoleDetailsPage");
const CourseRouting = lazyPage(() => import("./modules/course/CourseRouting.tsx"), "CourseRouting");
const ExcuseListPage = lazyPage(() => import("./modules/attendance/ExcuseListPage.tsx"), "ExcuseListPage");
const AlertListPage = lazyPage(() => import("./modules/attendance/AlertListPage.tsx"), "AlertListPage");
const GuardianRouting = lazyPage(() => import("./modules/guardian/GuardianRouting.tsx"), "GuardianRouting");
const SubjectRouting = lazyPage(() => import("./modules/subject/SubjectRouting.tsx"), "SubjectRouting");
const HelpCenterPage = lazyPage(() => import("./modules/help/HelpCenterPage.tsx"), "HelpCenterPage");
const CatalogRouting = lazyPage(() => import("./modules/catalog/CatalogRouting.tsx"), "CatalogRouting");
const SchoolProfilePage = lazyPage(() => import("./modules/school/SchoolProfilePage.tsx"), "SchoolProfilePage");
const EvaluationSchemesPage = lazyPage(() => import("./modules/academic/EvaluationSchemesPage.tsx"), "EvaluationSchemesPage");
const OrganizationListPage = lazyPage(() => import("./modules/organization/OrganizationListPage.tsx"), "OrganizationListPage");
const OrganizationDetailsPage = lazyPage(() => import("./modules/organization/OrganizationDetailsPage.tsx"), "OrganizationDetailsPage");

export const AppRouting = () => {
    const {pathname} = useLocation();
    return (
        <RouteErrorBoundary resetKey={pathname}>
        <Suspense fallback={<LoadingPage/>}>
        <Routes>
            <Route path="/" element={<MainLayout/>}>
                <Route path="home/*" element={<HomeRouting/>}/>
                <Route path="dashboard" element={<RequireAuthority authority={AuthorityKey.DASHBOARD_VIEW}><DashboardPage/></RequireAuthority>}/>
                <Route path="dashboard-ia" element={<RequireAuthority authority={AuthorityKey.ASSISTANT_USE}><AssistantDashboardPage/></RequireAuthority>}/>
                <Route path="students/*" element={<RequireAuthority authority={AuthorityKey.STUDENTS_VIEW}><StudentRouting/></RequireAuthority>}/>
                <Route path="enrollments/*" element={<RequireAuthority authority={AuthorityKey.ENROLLMENTS_VIEW}><EnrollmentRouting/></RequireAuthority>}/>
                <Route path="payments/*" element={<RequireAuthority authority={AuthorityKey.PAYMENTS_VIEW}><ReceiptRouting/></RequireAuthority>}/>
                <Route path="invoices/*" element={<RequireAuthority authority={AuthorityKey.INVOICES_VIEW}><InvoiceRouting/></RequireAuthority>}/>
                <Route path="accounts/*" element={<RequireAuthority authority={AuthorityKey.INVOICES_VIEW}><AccountRouting/></RequireAuthority>}/>
                <Route path="courses/*" element={<CourseRouting/>}/>
                <Route path="excuses" element={<RequireAuthority authority={AuthorityKey.EXCUSE_MANAGE}><ExcuseListPage/></RequireAuthority>}/>
                <Route path="alerts" element={<RequireAuthority authority={AuthorityKey.ATTENDANCE_VIEW}><AlertListPage/></RequireAuthority>}/>
                <Route path="subjects/*" element={<SubjectRouting/>}/>
                <Route path="school-profile" element={<RequireAuthority authority={AuthorityKey.ACADEMIC_CONFIGURATION_VIEW}><SchoolProfilePage/></RequireAuthority>}/>
                <Route path="evaluation-schemes" element={<RequireAuthority authority={AuthorityKey.ACADEMIC_CONFIGURATION_VIEW}><EvaluationSchemesPage/></RequireAuthority>}/>
                <Route path="assistant/connect" element={<Navigate to="/home" replace/>}/>
                <Route path="help" element={<HelpCenterPage/>}/>
                <Route path="catalog/*" element={<RequireAuthority authority={AuthorityKey.CATALOG_VIEW}><CatalogRouting/></RequireAuthority>}/>
                <Route path="guardians/*" element={<RequireAuthority authority={AuthorityKey.GUARDIANS_VIEW}><GuardianRouting/></RequireAuthority>}/>
                <Route path="specializations/*" element={<SpecializationRouting/>}/>
                <Route path="specializations/create" element={<RequireAuthority authority={AuthorityKey.SPECIALIZATION_CREATE}><SpecializationForm/></RequireAuthority>}/>
                <Route path="/users" element={<UserOptionsPage/>}>
                    <Route index element={<UserListPage/>}/>
                    <Route path="roles" element={<RoleListPage/>}/>
                    <Route path="authorities" element={<AuthorityListPage/>}/>
                    <Route path="invitations" element={<UserInvitationListPage/>}/>
                </Route>
                <Route path="/users/:id" element={<RequireAuthority authority={AuthorityKey.USER_DETAILS_VIEW}><UserDetailsPage/></RequireAuthority>}/>
                <Route path="/users/roles/:id" element={<RoleDetailsPage/>}/>
                <Route path="/organizations" element={<RequireAuthority authority={AuthorityKey.ORGANIZATIONS_VIEW}><OrganizationListPage/></RequireAuthority>}/>
                <Route path="/organizations/:id" element={<RequireAuthority authority={AuthorityKey.ORGANIZATIONS_VIEW}><OrganizationDetailsPage/></RequireAuthority>}/>

                {/* Full details screen (outside templates tabs) */}
                <Route path="/courses/templates/:id" element={<CourseTemplateDetailsPage/>}/>

                {/* Templates as separate screens (no tabs). */}
                <Route path="/courses/templates" element={<ListCourseTemplatePage/>}/>
            </Route>

            <Route path="/auth/*" element={<AuthPage/>}/>
            <Route path="/oauth/authorize" element={<OAuthAuthorizePage/>}/>

            <Route path="/errors" element={<ErrorsLayout/>}>
                <Route index element={<Error404/>}/>
                <Route path="403" element={<Error403/>}/>
                <Route path="404" element={<Error404/>}/>
                <Route path="500" element={<Error500/>}/>
                <Route path="503" element={<Error503/>}/>
            </Route>

            <Route path="*" element={<Navigate to="/errors/404" replace/>}/>
        </Routes>
        </Suspense>
        </RouteErrorBoundary>
    );
}
