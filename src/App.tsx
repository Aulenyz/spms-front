import './App.css';
import {lazy, Suspense} from "react";
import {AuthProvider} from "./contexts/AuthContext.tsx";
import {CompanyProvider} from "./contexts/CompanyContext.tsx";
import {AppRouting} from "./AppRouting.tsx";
import {BrowserRouter} from "react-router-dom";
import {ThemeProvider} from "./app/providers/ThemeProvider.tsx";
import {GlobalErrorGuard} from "./modules/errors/GlobalErrorGuard.tsx";
import {QueryClientProvider} from "@tanstack/react-query";
import {queryClient} from "./app/query/queryClient.ts";
import {SessionChangeGate} from "./app/session/SessionChangeGate.tsx";

// Los avisos no hacen falta para pintar la primera pantalla.
const AppToaster = lazy(() => import("./app/providers/AppToaster.tsx")
    .catch(() => ({AppToaster: () => null}))
    .then((module) => ({default: module.AppToaster})));

const App = () => {

    return (
        <QueryClientProvider client={queryClient}>
        <BrowserRouter>
            <ThemeProvider>
                <CompanyProvider>
                    <GlobalErrorGuard/>
                    <AuthProvider>
                        <AppRouting/>
                    </AuthProvider>
                </CompanyProvider>
            </ThemeProvider>
            <Suspense fallback={null}>
                <AppToaster/>
            </Suspense>
            <SessionChangeGate/>
        </BrowserRouter>
        </QueryClientProvider>
    );
};

export default App
