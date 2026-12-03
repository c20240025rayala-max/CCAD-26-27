import { SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { type NavGroup } from '@/types';
import { Link, usePage } from '@inertiajs/react';

export function NavMain({ groups = [] }: { groups: NavGroup[] }) {
    const page = usePage();
    const currentPath = page.url.split(/[?#]/)[0];
    const currentHash = page.url.split('#')[1];

    return (
        <>
            {groups.map((group) => (
                <SidebarGroup key={group.title} className="px-3 py-2">
                    <SidebarGroupLabel className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
                        {group.title}
                    </SidebarGroupLabel>
                    <SidebarMenu className="gap-1">
                        {group.items.map((item) => {
                            const itemPath = item.url.split(/[?#]/)[0];
                            const itemHash = item.url.split('#')[1];
                            const matchesPath = currentPath === itemPath || currentPath.startsWith(`${itemPath}/`);
                            const isActive = itemHash
                                ? matchesPath && currentHash === itemHash
                                : matchesPath && !(currentPath === itemPath && currentHash);

                            return (
                                <SidebarMenuItem key={item.title}>
                                    <SidebarMenuButton asChild isActive={isActive} className="h-10 px-3">
                                        <Link href={item.url} prefetch>
                                            {item.icon && <item.icon />}
                                            <span>{item.title}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            );
                        })}
                    </SidebarMenu>
                </SidebarGroup>
            ))}
        </>
    );
}
