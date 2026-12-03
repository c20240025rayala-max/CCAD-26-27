import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { usePage } from '@inertiajs/react';

export default function AppSidebarLayout({ children, breadcrumbs = [] }: { children: React.ReactNode; breadcrumbs?: BreadcrumbItem[] }) {
    const { flash } = usePage<SharedData>().props;

    return (
        <AppShell variant="sidebar">
            <AppSidebar />
            <AppContent variant="sidebar">
                <AppSidebarHeader breadcrumbs={breadcrumbs} />
                {(flash?.success || flash?.error) && (
                    <div className="mx-auto w-full max-w-[1600px] px-4 pt-4 md:px-6" aria-live="polite">
                        {flash.success && (
                            <p role="status" className="rounded-md border border-status-active/20 bg-accent px-4 py-3 text-sm text-primary">
                                {flash.success}
                            </p>
                        )}
                        {flash.error && (
                            <p role="alert" className="rounded-md border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                                {flash.error}
                            </p>
                        )}
                    </div>
                )}
                {children}
            </AppContent>
        </AppShell>
    );
}
