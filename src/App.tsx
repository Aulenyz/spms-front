import './App.css';
import {AuthProvider} from "./contexts/AuthContext.tsx";
import {CompanyProvider} from "./contexts/CompanyContext.tsx";
import {ToastContainer, ToastContainerProps} from "react-toastify";
import {AppRouting} from "./AppRouting.tsx";
import {BrowserRouter} from "react-router-dom";
import {ThemeProvider} from "./app/providers/ThemeProvider.tsx";
import {GlobalErrorGuard} from "./modules/errors/GlobalErrorGuard.tsx";
import {QueryClientProvider} from "@tanstack/react-query";
import {queryClient} from "./app/query/queryClient.ts";

/** Botón de cierre con nombre accesible en español (el de react-toastify es "close"). */
const ToastCloseButton: ToastContainerProps["closeButton"] = ({closeToast}) => (
    <button type="button" className="Toastify__close-button Toastify__close-button--light"
            aria-label="Cerrar notificación" onClick={closeToast}>
        <svg aria-hidden="true" viewBox="0 0 14 16"><path fillRule="evenodd" d="M7.71 8.23l3.75 3.75-1.48 1.48-3.75-3.75-3.75 3.75L1 11.98l3.75-3.75L1 4.48 2.48 3l3.75 3.75L9.98 3l1.48 1.48-3.75 3.75z"/></svg>
    </button>
);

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
            <ToastContainer
                position="top-right"
                toastClassName="app-toast"
                closeButton={ToastCloseButton}
                closeOnClick
                style={{zIndex: 20000}}
            />
        </BrowserRouter>
        </QueryClientProvider>
    );
};

export default App
