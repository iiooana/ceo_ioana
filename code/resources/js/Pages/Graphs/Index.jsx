import { useForm } from '@inertiajs/react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Label,
    LabelList,
    Line,
    LineChart,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import AppLayout from '../../Layouts/AppLayout';

const viz = {
    hours: '#257de0',
    activities: '#f47230',
    grid: '#e7e7e7',
    axis: '#c2c2c2',
    ink: '#191919',
    inkSecondary: '#666666',
    surface: '#ffffff',
};

const presets = [
    { label: '7 days', days: 7 },
    { label: '14 days', days: 14 },
    { label: '30 days', days: 30 },
    { label: '60 days', days: 60 },
    { label: '90 days', days: 90 },
];

function toDateValue(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function formatHours(hours) {
    const minutes = Math.round(hours * 60);

    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function ChartTooltip({ active, payload, label, format }) {
    if (!active || !payload?.length) {
        return null;
    }

    return (
        <div className="rounded-md border border-gray-200 bg-white px-3 py-2 shadow-sm">
            <p className="text-xs text-gray-500">{label}</p>
            {payload.map((entry) => (
                <div key={entry.dataKey} className="mt-1 flex items-center gap-2">
                    <span className="h-0.5 w-3 rounded-full" style={{ backgroundColor: entry.color }} />
                    <span className="text-sm font-semibold text-gray-900">{format(entry.value)}</span>
                    <span className="text-xs text-gray-500">{entry.name}</span>
                </div>
            ))}
        </div>
    );
}

function PeakLabel({ x, y, width, value, index, peakIndex, format }) {
    if (index !== peakIndex || value === 0) {
        return null;
    }

    return (
        <text x={x + width / 2} y={y - 6} textAnchor="middle" fontSize={11} fill={viz.ink} fontWeight={600}>
            {format(value)}
        </text>
    );
}

function StatTile({ label, value, hint }) {
    return (
        <div className="w-44 rounded-md border border-gray-200 bg-white px-3 py-2">
            <p className="text-xs font-medium text-gray-500">{label}</p>
            <p className="text-lg font-semibold text-blue-800">{value}</p>
            {hint && <p className="text-xs text-gray-600">{hint}</p>}
        </div>
    );
}

function ChartCard({ title, subtitle, children }) {
    return (
        <section className="rounded-md border border-gray-200 bg-white p-4">
            <h2 className="text-sm font-medium text-gray-900">{title}</h2>
            <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>
            <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                    {children}
                </ResponsiveContainer>
            </div>
        </section>
    );
}

const axisProps = {
    tick: { fill: viz.inkSecondary, fontSize: 11 },
    tickLine: false,
    axisLine: { stroke: viz.axis },
};

export default function Index({ filters, days, summary }) {
    const { data, setData, get, processing } = useForm({
        from: filters.from,
        to: filters.to,
    });

    function applyRange(from, to) {
        setData({ from, to });

        get('/graphs', {
            data: { from, to },
            preserveState: true,
            preserveScroll: true,
        });
    }

    function presetRange(dayCount) {
        const to = new Date();
        const from = new Date();
        from.setDate(from.getDate() - (dayCount - 1));

        return [toDateValue(from), toDateValue(to)];
    }

    function applyPreset(dayCount) {
        applyRange(...presetRange(dayCount));
    }

    const activePreset = presets.find((preset) => {
        const [from, to] = presetRange(preset.days);

        return filters.from === from && filters.to === to;
    })?.days;

    const peakIndex = (key) => days.reduce((best, day, index) => (day[key] > days[best][key] ? index : best), 0);

    const peakHoursIndex = days.length > 0 ? peakIndex('hours') : -1;
    const peakActivitiesIndex = days.length > 0 ? peakIndex('activities') : -1;
    const tickInterval = Math.max(0, Math.ceil(days.length / 12) - 1);

    return (
        <AppLayout>
            <h1>Graphs</h1>

            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    applyRange(data.from, data.to);
                }}
                className="mt-4 flex flex-wrap items-end gap-3 rounded-md border border-gray-200 bg-white p-4"
            >
                <div>
                    <label htmlFor="from" className="block">
                        From
                    </label>
                    <input
                        id="from"
                        type="date"
                        value={data.from}
                        max={data.to}
                        onChange={(e) => setData('from', e.target.value)}
                        className="mt-1"
                    />
                </div>

                <div>
                    <label htmlFor="to" className="block">
                        Until
                    </label>
                    <input
                        id="to"
                        type="date"
                        value={data.to}
                        min={data.from}
                        onChange={(e) => setData('to', e.target.value)}
                        className="mt-1"
                    />
                </div>

                <button type="submit" disabled={processing}>
                    Apply
                </button>

                <div className="flex gap-2">
                    {presets.map((preset) => (
                        <button
                            key={preset.days}
                            type="button"
                            aria-pressed={activePreset === preset.days}
                            onClick={() => applyPreset(preset.days)}
                            className={`cancel border ${
                                activePreset === preset.days
                                    ? 'border-indigo-500 font-semibold text-indigo-700'
                                    : 'border-gray-200'
                            }`}
                        >
                            {preset.label}
                        </button>
                    ))}
                </div>
            </form>

            <div className={`transition-opacity ${processing ? 'opacity-60' : 'opacity-100'}`}>
                <div className="mt-4 flex flex-wrap gap-3">
                    <StatTile
                        label="Total worked"
                        value={formatHours(summary.totalHours)}
                        hint={`${days.length} days in range`}
                    />
                    <StatTile label="Average per day" value={formatHours(summary.averageHours)} hint="Across the range" />
                    <StatTile
                        label="Activities completed"
                        value={summary.totalActivities}
                        hint={`${summary.averageActivities} / day`}
                    />
                    <StatTile
                        label="Busiest day"
                        value={summary.busiestDay ? formatHours(summary.busiestDay.hours) : '—'}
                        hint={summary.busiestDay?.label ?? 'Nothing logged'}
                    />
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4">
                    <ChartCard title="Hours worked per day" subtitle="Total duration of completed activities, by day">
                        <BarChart data={days} margin={{ top: 20, right: 16, bottom: 0, left: 0 }} barCategoryGap={2}>
                            <CartesianGrid stroke={viz.grid} vertical={false} />
                            <XAxis dataKey="label" interval={tickInterval} minTickGap={16} {...axisProps} />
                            <YAxis width={44} unit="h" {...axisProps} />
                            <Tooltip
                                cursor={{ fill: 'rgba(11,11,11,0.04)' }}
                                content={<ChartTooltip format={formatHours} />}
                            />
                            <ReferenceLine
                                y={summary.averageHours}
                                stroke={viz.inkSecondary}
                                strokeWidth={1.5}
                                strokeDasharray="6 4"
                            >
                                <Label
                                    value={`Average ${formatHours(summary.averageHours)}`}
                                    position="insideTopRight"
                                    fill={viz.inkSecondary}
                                    fontSize={11}
                                />
                            </ReferenceLine>
                            <Bar dataKey="hours" name="worked" fill={viz.hours} maxBarSize={24} radius={[4, 4, 0, 0]}>
                                <LabelList
                                    dataKey="hours"
                                    content={<PeakLabel peakIndex={peakHoursIndex} format={formatHours} />}
                                />
                            </Bar>
                        </BarChart>
                    </ChartCard>

                    <ChartCard title="Activities completed per day" subtitle="Activities with a start and an end time, by day">
                        <BarChart data={days} margin={{ top: 20, right: 16, bottom: 0, left: 0 }} barCategoryGap={2}>
                            <CartesianGrid stroke={viz.grid} vertical={false} />
                            <XAxis dataKey="label" interval={tickInterval} minTickGap={16} {...axisProps} />
                            <YAxis width={44} allowDecimals={false} {...axisProps} />
                            <Tooltip
                                cursor={{ fill: 'rgba(11,11,11,0.04)' }}
                                content={<ChartTooltip format={(value) => `${value} activities`} />}
                            />
                            <ReferenceLine
                                y={summary.averageActivities}
                                stroke={viz.inkSecondary}
                                strokeWidth={1.5}
                                strokeDasharray="6 4"
                            >
                                <Label
                                    value={`Average ${summary.averageActivities}`}
                                    position="insideTopRight"
                                    fill={viz.inkSecondary}
                                    fontSize={11}
                                />
                            </ReferenceLine>
                            <Bar
                                dataKey="activities"
                                name="completed"
                                fill={viz.activities}
                                maxBarSize={24}
                                radius={[4, 4, 0, 0]}
                            >
                                <LabelList
                                    dataKey="activities"
                                    content={<PeakLabel peakIndex={peakActivitiesIndex} format={(value) => value} />}
                                />
                            </Bar>
                        </BarChart>
                    </ChartCard>

                    <ChartCard
                        title="Average worked per day"
                        subtitle="Rolling 7 day average of hours worked, against the range average"
                    >
                        <LineChart data={days} margin={{ top: 20, right: 56, bottom: 0, left: 0 }}>
                            <CartesianGrid stroke={viz.grid} vertical={false} />
                            <XAxis dataKey="label" interval={tickInterval} minTickGap={16} {...axisProps} />
                            <YAxis width={44} unit="h" {...axisProps} />
                            <Tooltip
                                cursor={{ stroke: viz.axis, strokeWidth: 1 }}
                                content={<ChartTooltip format={formatHours} />}
                            />
                            <ReferenceLine
                                y={summary.averageHours}
                                stroke={viz.inkSecondary}
                                strokeWidth={1.5}
                                strokeDasharray="6 4"
                            >
                                <Label
                                    value={`Range average ${formatHours(summary.averageHours)}`}
                                    position="insideTopRight"
                                    fill={viz.inkSecondary}
                                    fontSize={11}
                                />
                            </ReferenceLine>
                            <Line
                                type="monotone"
                                dataKey="rollingAverage"
                                name="7 day average"
                                stroke={viz.hours}
                                strokeWidth={2}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                dot={false}
                                activeDot={{ r: 4, strokeWidth: 2, stroke: viz.surface }}
                                isAnimationActive={false}
                            >
                                <LabelList
                                    dataKey="rollingAverage"
                                    content={({ x, y, value, index }) =>
                                        index === days.length - 1 ? (
                                            <text x={x + 8} y={y + 4} fontSize={11} fill={viz.ink} fontWeight={600}>
                                                {formatHours(value)}
                                            </text>
                                        ) : null
                                    }
                                />
                            </Line>
                        </LineChart>
                    </ChartCard>
                </div>

                <details className="mt-4 rounded-md border border-gray-200 bg-white p-4">
                    <summary className="cursor-pointer text-sm font-medium text-gray-900">Show data table</summary>
                    <div className="mt-3 overflow-x-auto">
                        <table className="w-full border-collapse text-sm tabular-nums">
                            <thead>
                                <tr className="border-b border-gray-200 text-left text-xs font-medium text-gray-500">
                                    <th className="p-2">Day</th>
                                    <th className="p-2">Hours worked</th>
                                    <th className="p-2">Activities completed</th>
                                    <th className="p-2">7 day average</th>
                                </tr>
                            </thead>
                            <tbody>
                                {days.map((day) => (
                                    <tr key={day.date} className="border-b border-gray-100">
                                        <td className="p-2 whitespace-nowrap text-gray-900">{day.date}</td>
                                        <td className="p-2 text-gray-900">{formatHours(day.hours)}</td>
                                        <td className="p-2 text-gray-900">{day.activities}</td>
                                        <td className="p-2 text-gray-900">{formatHours(day.rollingAverage)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </details>
            </div>
        </AppLayout>
    );
}
