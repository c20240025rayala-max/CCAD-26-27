import AppLayout from '@/layouts/app-layout';
import { formatCurrency } from '@/lib/currency';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { Activity, ArrowRight, CircleDollarSign, Factory, Plus, Zap } from 'lucide-react';

type DashboardPeriod = 'week' | 'month' | 'year';

interface DashboardSummary {
    totalStations: number;
    activeStations: number;
    maintenanceStations: number;
    inactiveStations: number;
    installedCapacityMw: number;
    totalReadings: number;
    totalGenerationKwh: number;
    totalPeakOutputMw: number;
    totalGrossPayout: string;
    generationThisMonthKwh: number;
    peakOutputThisMonthMw: number;
}

interface GenerationBucket {
    date: string;
    label: string;
    generationKwh: number;
}

interface StationTypeGeneration {
    stationType: string;
    generationKwh: number;
}

interface StationGeneration {
    stationCode: string;
    generationKwh: number;
}

interface LatestStation {
    stationCode: string;
    stationType: string | null;
    operator: string | null;
    gridZone: string | null;
    status: string;
    installedCapacityMw: string | number;
    readingCount: number;
    createdAt: string | null;
}

interface RecentReading {
    readingId: number;
    stationCode: string;
    readingTimestamp: string | null;
    generationKwh: string | number;
    peakMw: string | number;
    tariffRate: string | number;
    grossPayout: string | number;
}

interface Props {
    summary: DashboardSummary;
    generationTrend: GenerationBucket[];
    monthlyGenerationTrend: GenerationBucket[];
    generationByType: StationTypeGeneration[];
    stationGeneration: StationGeneration[];
    latestStations: LatestStation[];
    recentReadings: RecentReading[];
    period: DashboardPeriod;
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Dashboard', href: '/dashboard' }];
const numberFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
function formatRate(value: string | number): string {
    const match = String(value).trim().match(/^(-?)(\d+)(?:\.(\d+))?$/);
    if (!match) return '₱—';

    const [, sign, whole, decimals = ''] = match;
    return `₱${sign}${BigInt(whole).toLocaleString()}.${decimals.padEnd(4, '0').slice(0, 4)}`;
}

function MetricCard({
    label,
    value,
    detail,
    icon: Icon,
    iconClass,
    href,
    valueClassName = '',
    title,
}: {
    label: string;
    value: string;
    detail: React.ReactNode;
    icon: typeof Zap;
    iconClass: string;
    href: string;
    valueClassName?: string;
    title?: string;
}) {
    return (
        <Link
            href={href}
            className="bg-card block min-w-0 rounded-xl border p-4 transition-colors hover:border-primary/40 sm:p-5"
        >
            <div className="flex items-start justify-between gap-3">
                <p className="text-muted-foreground text-sm font-medium">{label}</p>
                <div className={`shrink-0 rounded-md p-2 ${iconClass}`}>
                    <Icon className="size-4" aria-hidden="true" />
                </div>
            </div>
            <p
                title={title}
                className={`mt-2 min-w-0 break-words text-2xl font-semibold leading-tight tracking-tight tabular-nums ${valueClassName}`}
            >
                {value}
            </p>
            <div className="text-muted-foreground mt-3 text-sm">{detail}</div>
        </Link>
    );
}

function formatTimestamp(value: string | null): string {
    if (!value) return '—';
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
    if (!match) return value;

    const [, year, month, day, hour, minute] = match;
    const date = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute));
    if (date.getFullYear() !== Number(year) || date.getMonth() !== Number(month) - 1 || date.getDate() !== Number(day)) return value;

    return date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
}

export default function Dashboard({
    summary,
    generationTrend,
    monthlyGenerationTrend,
    generationByType,
    stationGeneration,
    latestStations,
    recentReadings,
    period,
}: Props) {
    const maxDailyGeneration = Math.max(...generationTrend.map((bucket) => bucket.generationKwh), 1);
    const maxMonthlyGeneration = Math.max(...monthlyGenerationTrend.map((bucket) => bucket.generationKwh), 1);
    const maxTypeGeneration = Math.max(...generationByType.map((item) => item.generationKwh), 1);
    const maxStationGeneration = Math.max(...stationGeneration.map((item) => item.generationKwh), 1);
    const trendDescription: Record<DashboardPeriod, string> = {
        week: 'Energy generated over the last seven days.',
        month: 'Energy generated over the last twelve weeks.',
        year: 'Energy generated over the last twelve months.',
    };

    const statusItems = [
        { label: 'Active', filter: 'active', count: summary.activeStations, color: 'bg-status-active' },
        { label: 'Maintenance', filter: 'maintenance', count: summary.maintenanceStations, color: 'bg-status-maintenance' },
        { label: 'Inactive', filter: 'inactive', count: summary.inactiveStations, color: 'bg-status-inactive' },
    ];
    const activeStatusEnd = summary.totalStations ? (summary.activeStations / summary.totalStations) * 100 : 0;
    const maintenanceStatusEnd = summary.totalStations
        ? activeStatusEnd + (summary.maintenanceStations / summary.totalStations) * 100
        : 0;
    const statusDonutBackground = summary.totalStations
        ? `conic-gradient(#16865b 0% ${activeStatusEnd}%, #d69a32 ${activeStatusEnd}% ${maintenanceStatusEnd}%, #94a3a8 ${maintenanceStatusEnd}% 100%)`
        : 'conic-gradient(var(--border) 0% 100%)';
    const chartPoints = generationTrend.map((bucket, index) => ({
        bucket,
        x: 28 + (index * 544) / Math.max(generationTrend.length - 1, 1),
        y: 184 - (bucket.generationKwh / maxDailyGeneration) * 150,
    }));

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />
            <main className="mx-auto w-full max-w-[1600px] space-y-6 p-4 md:p-6">
                <header className="flex flex-wrap items-end justify-between gap-5 rounded-xl border bg-card p-5 sm:p-6">
                    <div>
                        <p className="text-xs font-semibold tracking-[0.12em] text-primary uppercase">Energy operations</p>
                        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Power overview</h1>
                        <p className="text-muted-foreground mt-1 text-sm">Generation, station health, and meter readings at a glance.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Link
                            href={route('power-stations.create')}
                            className="inline-flex items-center gap-2 rounded-md border bg-card px-4 py-2.5 text-sm font-medium transition-colors hover:bg-muted"
                        >
                            <Plus className="size-4" aria-hidden="true" />
                            Add station
                        </Link>
                        <Link
                            href={route('power-readings.create')}
                            className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium transition-colors"
                        >
                            <Plus className="size-4" aria-hidden="true" />
                            Add reading
                        </Link>
                    </div>
                </header>

                <section aria-label="Power metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <MetricCard
                        label="Power stations"
                        value={numberFormat.format(summary.totalStations)}
                        detail={`${numberFormat.format(summary.installedCapacityMw)} MW installed · ${numberFormat.format(summary.totalReadings)} readings`}
                        icon={Factory}
                        iconClass="bg-accent text-primary"
                        href={route('power-stations.index')}
                    />
                    <MetricCard
                        label="Active stations"
                        value={numberFormat.format(summary.activeStations)}
                        detail={`${numberFormat.format(summary.maintenanceStations)} in maintenance · ${numberFormat.format(summary.inactiveStations)} inactive`}
                        icon={Activity}
                        iconClass="bg-accent text-primary"
                        href={route('power-stations.index', { status: 'active' })}
                    />
                    <MetricCard
                        label="Total energy generated"
                        value={`${numberFormat.format(summary.totalGenerationKwh)} kWh`}
                        detail={`${numberFormat.format(summary.generationThisMonthKwh)} kWh this month`}
                        icon={Zap}
                        iconClass="bg-accent text-primary"
                        href={route('power-readings.index')}
                    />
                    <MetricCard
                        label="Total gross payout"
                        value={formatCurrency(summary.totalGrossPayout)}
                        detail="Energy generated × feed-in tariff"
                        icon={CircleDollarSign}
                        iconClass="bg-accent text-primary"
                        href={route('power-readings.index')}
                        title={formatCurrency(summary.totalGrossPayout)}
                        valueClassName="text-base sm:text-lg"
                    />
                </section>

                <section id="analytics" className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]">
                    <div className="bg-card min-w-0 rounded-xl border p-5 sm:p-6">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <h2 className="font-semibold">Daily generation</h2>
                                <p className="text-muted-foreground mt-1 text-sm">{trendDescription[period]}</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="rounded-md bg-accent px-2.5 py-1.5 text-xs font-medium text-primary">kWh</span>
                                <label>
                                    <span className="sr-only">Generation trend period</span>
                                    <select
                                        aria-label="Generation trend period"
                                        value={period}
                                        onChange={(event) =>
                                            router.get(
                                                route('dashboard'),
                                                { period: event.target.value as DashboardPeriod },
                                                { preserveScroll: true, preserveState: true, replace: true },
                                            )
                                        }
                                        className="bg-background text-foreground rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                                    >
                                        <option value="week">7 days</option>
                                        <option value="month">12 weeks</option>
                                        <option value="year">12 months</option>
                                    </select>
                                </label>
                            </div>
                        </div>
                        {generationTrend.length > 0 ? (
                            <div className="mt-6">
                                <svg
                                    viewBox="0 0 600 220"
                                    role="img"
                                    aria-label="Power generation trend in kilowatt-hours"
                                    className="h-52 w-full"
                                >
                                    {[34, 72, 110, 148, 184].map((y) => (
                                        <line key={y} x1="28" x2="572" y1={y} y2={y} stroke="var(--border)" strokeWidth="1" />
                                    ))}
                                    <polyline
                                        points={chartPoints.map(({ x, y }) => `${x},${y}`).join(' ')}
                                        fill="none"
                                        stroke="var(--primary)"
                                        strokeWidth="3"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    />
                                    {chartPoints.map(({ bucket, x, y }) => (
                                        <circle key={bucket.date} cx={x} cy={y} r="4" fill="var(--card)" stroke="var(--primary)" strokeWidth="2">
                                            <title>{`${bucket.label}: ${numberFormat.format(bucket.generationKwh)} kWh`}</title>
                                        </circle>
                                    ))}
                                </svg>
                                <div
                                    className="text-muted-foreground mt-2 grid gap-2 text-xs"
                                    style={{ gridTemplateColumns: `repeat(${generationTrend.length}, minmax(0, 1fr))` }}
                                >
                                    {generationTrend.map((bucket) => (
                                        <span key={bucket.date} className="truncate text-center" title={bucket.label}>
                                            {bucket.label}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <p className="text-muted-foreground py-12 text-center text-sm">Generation will appear when readings are recorded.</p>
                        )}
                    </div>

                    <div className="bg-card rounded-xl border p-5 sm:p-6">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h2 className="font-semibold">Station status</h2>
                                <p className="text-muted-foreground mt-1 text-sm">{numberFormat.format(summary.totalStations)} stations registered</p>
                            </div>
                            <Link
                                href={route('power-stations.index')}
                                className="text-primary text-sm font-medium hover:underline"
                            >
                                View all
                            </Link>
                        </div>
                        <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:items-center">
                            <div className="relative size-36 shrink-0 rounded-full" style={{ background: statusDonutBackground }}>
                                <div className="bg-card absolute inset-4 flex flex-col items-center justify-center rounded-full">
                                    <span className="text-muted-foreground text-xs">Stations</span>
                                    <span className="mt-1 max-w-full text-xl font-semibold break-words tabular-nums">
                                        {numberFormat.format(summary.totalStations)}
                                    </span>
                                </div>
                            </div>
                            <div className="w-full space-y-3">
                                {statusItems.map((status) => (
                                    <Link
                                        key={status.label}
                                        href={route('power-stations.index', { status: status.filter })}
                                        className="flex items-center justify-between gap-3 rounded-sm text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    >
                                        <span className="flex items-center gap-2">
                                            <span className={`size-2.5 rounded-full ${status.color}`} />
                                            {status.label}
                                        </span>
                                        <span className="font-medium tabular-nums">
                                            {numberFormat.format(status.count)}
                                            <span className="text-muted-foreground ml-2 text-xs">
                                                {summary.totalStations ? `${Math.round((status.count / summary.totalStations) * 100)}%` : '0%'}
                                            </span>
                                        </span>
                                    </Link>
                                ))}
                            </div>
                        </div>
                        <div className="text-muted-foreground mt-6 flex flex-wrap justify-between gap-2 border-t pt-4 text-sm">
                            <span>Peak output</span>
                            <span className="text-foreground font-medium tabular-nums">
                                {numberFormat.format(summary.totalPeakOutputMw)} MW
                                <span className="text-muted-foreground ml-2 text-xs">
                                    {numberFormat.format(summary.peakOutputThisMonthMw)} MW this month
                                </span>
                            </span>
                        </div>
                    </div>
                </section>

                <section className="grid gap-4 xl:grid-cols-2">
                    <div className="bg-card min-w-0 rounded-xl border p-5 sm:p-6">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <h2 className="font-semibold">Monthly energy generation</h2>
                                <p className="text-muted-foreground mt-1 text-sm">Generation over the last 12 months.</p>
                            </div>
                            <span className="rounded-md bg-accent px-3 py-1 text-xs font-medium text-primary">
                                kWh
                            </span>
                        </div>
                        {monthlyGenerationTrend.length > 0 ? (
                            <div className="mt-6 grid h-48 grid-cols-6 gap-2 sm:grid-cols-12 sm:gap-3">
                                {monthlyGenerationTrend.map((bucket) => {
                                    const barHeight =
                                        bucket.generationKwh > 0 ? Math.max((bucket.generationKwh / maxMonthlyGeneration) * 100, 5) : 2;

                                    return (
                                        <div key={bucket.date} className="flex min-w-0 flex-col items-center justify-end gap-2">
                                            <div className="bg-muted flex h-32 w-full items-end rounded-sm">
                                                <div
                                                    className="w-full rounded-t-sm bg-primary"
                                                    style={{ height: `${barHeight}%` }}
                                                    title={`${bucket.label}: ${numberFormat.format(bucket.generationKwh)} kWh`}
                                                />
                                            </div>
                                            <span className="text-muted-foreground text-[10px] sm:text-xs">{bucket.label}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="text-muted-foreground py-12 text-center text-sm">Monthly generation will appear when readings are recorded.</p>
                        )}
                    </div>

                    <div className="bg-card min-w-0 rounded-xl border p-5 sm:p-6">
                        <h2 className="font-semibold">Generation by station type</h2>
                        <p className="text-muted-foreground mt-1 text-sm">Technology types grouped by generated energy.</p>
                        {generationByType.length ? (
                            <div className="mt-6 space-y-5">
                                {generationByType.map((item) => (
                                    <div key={item.stationType} className="space-y-2">
                                        <div className="flex items-center justify-between gap-4 text-sm">
                                            <span className="font-medium">{item.stationType}</span>
                                            <span className="text-muted-foreground tabular-nums">{numberFormat.format(item.generationKwh)} kWh</span>
                                        </div>
                                        <div className="bg-muted h-2 overflow-hidden rounded-full">
                                            <div
                                                className="bg-primary h-full rounded-full"
                                                style={{ width: `${(item.generationKwh / maxTypeGeneration) * 100}%` }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-muted-foreground py-12 text-center text-sm">Generation by type will appear when readings are recorded.</p>
                        )}
                    </div>
                </section>

                <section className="grid gap-4 xl:grid-cols-2">
                    <div className="bg-card min-w-0 rounded-xl border p-5 sm:p-6">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <h2 className="font-semibold">Power generation by station</h2>
                                <p className="text-muted-foreground mt-1 text-sm">Top stations by recorded energy.</p>
                            </div>
                            <Link href={route('power-stations.index')} className="text-sm font-medium hover:underline">
                                View stations
                            </Link>
                        </div>
                        {stationGeneration.length ? (
                            <div className="mt-5 space-y-4">
                                {stationGeneration.map((station) => (
                                    <div key={station.stationCode} className="space-y-2">
                                        <div className="flex items-center justify-between gap-4 text-sm">
                                            <span className="font-medium">{station.stationCode}</span>
                                            <span className="text-muted-foreground tabular-nums">{numberFormat.format(station.generationKwh)} kWh</span>
                                        </div>
                                        <div className="bg-muted h-1.5 overflow-hidden rounded-full">
                                            <div
                                                className="bg-primary h-full rounded-full"
                                                style={{ width: `${(station.generationKwh / maxStationGeneration) * 100}%` }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-muted-foreground py-12 text-center text-sm">Station totals will appear when readings are recorded.</p>
                        )}
                    </div>

                    <div className="bg-card overflow-hidden rounded-xl border">
                        <div className="flex items-center justify-between gap-3 border-b p-5">
                            <div>
                                <h2 className="font-semibold">Latest registered stations</h2>
                                <p className="text-muted-foreground mt-1 text-sm">Most recently added power stations.</p>
                            </div>
                            <Link href={route('power-stations.index')} className="text-sm font-medium hover:underline">
                                View all
                            </Link>
                        </div>
                        {latestStations.length ? (
                            <ul className="divide-y">
                                {latestStations.map((station) => (
                                    <li key={station.stationCode} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium">{station.stationCode}</p>
                                            <p className="text-muted-foreground mt-0.5 text-xs">
                                                {[station.stationType, station.operator, station.gridZone].filter(Boolean).join(' · ') || 'Station details unavailable'}
                                            </p>
                                        </div>
                                        <span className="text-muted-foreground text-xs">{station.createdAt ?? '—'}</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-muted-foreground px-5 py-12 text-center text-sm">No power stations have been registered.</p>
                        )}
                    </div>
                </section>

                <section className="bg-card overflow-hidden rounded-xl border">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5">
                        <div>
                            <h2 className="font-semibold">Recent readings</h2>
                            <p className="text-muted-foreground mt-1 text-sm">Latest generation, peak output, and payout records.</p>
                        </div>
                        <Link href={route('power-readings.index')} className="inline-flex items-center gap-1 text-sm font-medium hover:underline">
                            All readings <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                    </div>
                    {recentReadings.length ? (
                        <div className="w-full">
                            <table className="w-full table-fixed text-left text-sm">
                                <colgroup>
                                    <col style={{ width: '16%' }} />
                                    <col style={{ width: '16%' }} />
                                    <col style={{ width: '14%' }} />
                                    <col style={{ width: '12%' }} />
                                    <col style={{ width: '16%' }} />
                                    <col style={{ width: '26%' }} />
                                </colgroup>
                                <thead className="bg-muted/40 text-muted-foreground text-xs tracking-wide uppercase">
                                    <tr>
                                        <th className="px-3 py-3 font-medium sm:px-4">Station</th>
                                        <th className="px-3 py-3 font-medium sm:px-4">Reading time</th>
                                        <th className="px-3 py-3 font-medium sm:px-4">Generated</th>
                                        <th className="px-3 py-3 font-medium sm:px-4">Peak output</th>
                                        <th className="px-3 py-3 font-medium sm:px-4">Tariff</th>
                                        <th className="px-3 py-3 font-medium sm:px-4">Gross payout</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentReadings.map((reading) => (
                                        <tr key={reading.readingId} className="border-t">
                                            <td className="break-words px-3 py-4 font-medium sm:px-4">{reading.stationCode}</td>
                                            <td className="text-muted-foreground break-words px-3 py-4 text-xs sm:px-4">
                                                {formatTimestamp(reading.readingTimestamp)}
                                            </td>
                                            <td className="break-words px-3 py-4 tabular-nums sm:px-4">
                                                {numberFormat.format(Number(reading.generationKwh))} kWh
                                            </td>
                                            <td className="break-words px-3 py-4 tabular-nums sm:px-4">
                                                {numberFormat.format(Number(reading.peakMw))} MW
                                            </td>
                                            <td className="break-words px-3 py-4 tabular-nums sm:px-4">
                                                {formatRate(reading.tariffRate)} <span className="text-muted-foreground">/kWh</span>
                                            </td>
                                            <td className="break-words px-3 py-4 font-semibold tabular-nums sm:px-4">
                                                {formatCurrency(reading.grossPayout)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center px-6 py-10 text-center">
                            <div className="bg-muted text-muted-foreground rounded-full p-3">
                                <Activity className="size-5" aria-hidden="true" />
                            </div>
                            <p className="mt-3 font-medium">No readings yet</p>
                            <p className="text-muted-foreground mt-1 text-sm">Add a reading to start tracking generation.</p>
                            <Link
                                href={route('power-readings.create')}
                                className="bg-primary text-primary-foreground mt-4 inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium"
                            >
                                <Plus className="size-4" aria-hidden="true" />
                                Add reading
                            </Link>
                        </div>
                    )}
                </section>
            </main>
        </AppLayout>
    );
}
