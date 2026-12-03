import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { type NavGroup } from '@/types';
import { Link } from '@inertiajs/react';
import { Activity, BarChart3, Factory, Layers3, LayoutGrid, MapPinned, UsersRound } from 'lucide-react';
import AppLogo from './app-logo';

const navGroups: NavGroup[] = [
    {
        title: 'Main',
        items: [
            { title: 'Dashboard', url: '/dashboard', icon: LayoutGrid },
            { title: 'Power stations', url: '/power-stations', icon: Factory },
            { title: 'Power readings', url: '/power-readings', icon: Activity },
            { title: 'Reports & analytics', url: '/dashboard#analytics', icon: BarChart3 },
        ],
    },
    {
        title: 'Management',
        items: [
            { title: 'Station types', url: '/station-types', icon: Layers3 },
            { title: 'Operators', url: '/operators', icon: UsersRound },
            { title: 'Grid zones', url: '/grid-zones', icon: MapPinned },
        ],
    },
];

export function AppSidebar() {
    return (
        <Sidebar collapsible="icon" variant="sidebar">
            <SidebarHeader className="border-sidebar-border border-b p-3">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/dashboard" prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain groups={navGroups} />
            </SidebarContent>

            <SidebarFooter className="border-sidebar-border border-t p-3">
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
