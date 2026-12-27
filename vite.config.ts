import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'

/** Agrupa dependencias de node_modules en chunks de vendor estables (mejor caché entre despliegues). */
const vendorChunks: Record<string, string[]> = {
    'vendor-react': ['react', 'react-dom', 'react-router', 'react-router-dom', 'scheduler', '@remix-run/router'],
    'vendor-query': ['@tanstack/react-query', '@tanstack/query-core'],
    'vendor-charts': ['chart.js', 'react-chartjs-2', '@kurkle/color'],
    'vendor-forms': ['react-hook-form', '@hookform/resolvers', 'yup', 'property-expr', 'tiny-case', 'toposort'],
    'vendor-date': ['react-datepicker', 'date-fns', '@floating-ui'],
    'vendor-toast': ['react-toastify'],
    'vendor-ui': ['clsx'],
};

/**
 * Hooks y observadores de react-query. El arranque solo necesita el cliente y su proveedor, así que van en un chunk
 * aparte que descargan las pantallas.
 */
const queryHooks = /[\\/](use\w+|\w+Observer|suspense|errorBoundaryUtils|QueryErrorResetBoundary)\.js$/;

const packageName = (id: string): string | undefined => {
    const match = id.split('node_modules/').pop()?.match(/^(@[^/]+\/[^/]+|[^/]+)/);
    return match?.[1];
};

export default defineConfig({
    plugins: [react()],
    build: {
        rollupOptions: {
            output: {
                manualChunks(id: string) {
                    // Las hojas de estilo van con quien las importa: agruparlas obligaría a cargar el JS de su paquete.
                    if (!id.includes('node_modules') || id.endsWith('.css')) return undefined;
                    const name = packageName(id);
                    if (!name) return undefined;
                    if (name.startsWith('@tanstack/') && queryHooks.test(id)) return 'vendor-query-hooks';
                    for (const [chunk, packages] of Object.entries(vendorChunks)) {
                        if (packages.some((pkg) => name === pkg || name.startsWith(`${pkg}/`))) return chunk;
                    }
                    return undefined;
                },
            },
        },
    },
});
