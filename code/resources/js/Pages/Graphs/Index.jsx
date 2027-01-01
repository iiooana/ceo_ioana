import { useForm } from '@inertiajs/react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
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
    start: '#257de0',
    end: '#f47230',
    up: '#257de0',
    down: '#f47230',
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
    if (hours === null || hours === undefined) {
        return '—';
    }

    const minutes = Math.round(hours * 60);

    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function formatClock(hour) {
    if (hour === null || hour === undefined) {
        return '—';
    }

    const minutes = Math.round(hour * 60);
    const dayOffset = Math.floor(minutes / 1440);
    const withinDay = ((minutes % 1440) + 1440) % 1440;
    const clock = `${String(Math.floor(withinDay / 60)).padStart(2, '0')}:${String(withinDay % 60).padStart(2, '0')}`;

    return dayOffset === 0 ? clock : `${clock} (+${dayOffset}d)`;
}

function formatDelta(hours) {
    if (hours === null || hours === undefined) {
        return '—';
    }

    const minutes = Math.round(hours * 60);

    if (minutes === 0) {
        return '0m';
    }

    const size = Math.abs(minutes);
    const sign = minutes > 0 ? '+' : '−';

    return size < 60 ? `${sign}${size}m` : `${sign}${Math.floor(size / 60)}h ${size % 60}m`;
}

function formatShift(hours) {
    if (hours === null || hours === undefined) {
        return 'Not enough days';
    }

    const minutes = Math.round(Math.abs(hours) * 60);

    if (minutes === 0) {
        return 'Unchanged';
    }

    return `${formatHours(minutes / 60)} ${hours > 0 ? 'later' : 'earlier'}`;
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

function RoutineTooltip({ active, payload, label }) {
    if (!active || !payload?.length) {
        return null;
    }

    const day = payload[0].payload;

    if (day.start === null) {
        return (
            <div className="rounded-md border border-gray-200 bg-white px-3 py-2 shadow-sm">
                <p className="text-xs text-gray-500">{label}</p>
                <p className="mt-1 text-sm text-gray-600">Nothing logged</p>
            </div>
        );
    }

    return (
        <div className="rounded-md border border-gray-200 bg-white px-3 py-2 shadow-sm">
            <p className="text-xs text-gray-500">
                {label} · {day.weekday}
            </p>
            <p className="mt-1 text-sm font-semibold text-gray-900">
                {formatClock(day.start)} → {formatClock(day.end)}
            </p>
            <p className="text-xs text-gray-500">{formatHours(day.hoursSpan)} from first to last activity</p>
        </div>
    );
}

function TooltipSection({ title, children }) {
    return (
        <div className="mt-2 border-t border-gray-100 pt-2">
            <p className="text-[10px] font-medium tracking-wide text-gray-400 uppercase">{title}</p>
            <div className="mt-1 space-y-0.5">{children}</div>
        </div>
    );
}

function TooltipRow({ label, value, strong }) {
    return (
        <div className="flex items-baseline justify-between gap-6">
            <span className="text-xs text-gray-500">{label}</span>
            <span className={`text-xs tabular-nums text-gray-900 ${strong ? 'font-semibold' : ''}`}>{value}</span>
        </div>
    );
}

function AverageChangeTooltip({ active, payload, label }) {
    if (!active || !payload?.length) {
        return null;
    }

    const day = payload[0].payload;
    const change = day.rollingChange;

    return (
        <div className="min-w-60 rounded-md border border-gray-200 bg-white px-3 py-2 shadow-sm">
            <p className="text-xs text-gray-500">
                {day.weekday} · {label}
            </p>

            <div className="mt-1 flex items-center gap-2">
                <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: change >= 0 ? viz.up : viz.down }}
                />
                <span className="text-base font-semibold tabular-nums text-gray-900">{formatDelta(change)}</span>
                <span className="text-xs text-gray-500">
                    the average {change > 0 ? 'rose' : change < 0 ? 'fell' : 'held steady'}
                </span>
            </div>

            <TooltipSection title={`7 days ending ${label}`}>
                <TooltipRow label="Average" value={`${formatHours(day.rollingAverage)} a day`} />
                <TooltipRow label="Total" value={formatHours(day.rollingTotal)} />
            </TooltipSection>

            {day.swing !== null && (
                <TooltipSection title="What moved it">
                    <TooltipRow label={`Added ${label}`} value={formatHours(day.hours)} />
                    <TooltipRow label={`Dropped ${day.swingAgainst}`} value={formatHours(day.swingAgainstHours)} />
                    <TooltipRow label="Difference" value={formatDelta(day.swing)} strong />
                </TooltipSection>
            )}
        </div>
    );
}

function ChangeLabel({ x, y, width, height, value, index, peakIndex }) {
    if (index !== peakIndex || !value) {
        return null;
    }

    return (
        <text
            x={x + width / 2}
            y={value > 0 ? y - 6 : y + height + 14}
            textAnchor="middle"
            fontSize={11}
            fill={viz.ink}
            fontWeight={600}
        >
            {formatDelta(value)}
        </text>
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

function DayTick({ x, y, payload, data, labelEvery }) {
    const day = data[payload.index];

    if (!day) {
        return null;
    }

    const weekend = day.weekday === 'Sat' || day.weekday === 'Sun';

    return (
        <g>
            {payload.index % labelEvery === 0 && (
                <text x={x} y={y + 12} textAnchor="middle" fontSize={11} fill={viz.inkSecondary}>
                    {day.label}
                </text>
            )}
            <text
                x={x}
                y={y + 26}
                textAnchor="middle"
                fontSize={10}
                fontWeight={weekend ? 700 : 400}
                fill={weekend ? viz.ink : viz.axis}
            >
                {day.weekday.charAt(0)}
            </text>
        </g>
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

export default function Index({ filters, days, summary, routine, routineSummary }) {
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
    const biggestChangeIndex =
        days.length > 0
            ? days.reduce(
                  (best, day, index) =>
                      Math.abs(day.rollingChange ?? 0) > Math.abs(days[best].rollingChange ?? 0) ? index : best,
                  0,
              )
            : -1;
    const tickInterval = Math.max(0, Math.ceil(days.length / 12) - 1);

    const loggedRoutine = routine.filter((day) => day.start !== null);
    const earliestHour = loggedRoutine.length > 0 ? Math.min(...loggedRoutine.map((day) => day.start)) : 8;
    const latestHour = loggedRoutine.length > 0 ? Math.max(...loggedRoutine.map((day) => day.end)) : 18;
    const clockDomain = [Math.max(0, Math.floor(earliestHour) - 1), Math.ceil(latestHour) + 1];
    const clockTicks = Array.from(
        { length: Math.ceil((clockDomain[1] - clockDomain[0]) / 2) + 1 },
        (_, index) => clockDomain[0] + index * 2,
    ).filter((tick) => tick <= clockDomain[1]);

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
                            <XAxis
                                dataKey="label"
                                interval={0}
                                height={34}
                                {...axisProps}
                                tick={<DayTick data={days} labelEvery={tickInterval + 1} />}
                            />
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
                                    fill={viz.ink}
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
                            <XAxis
                                dataKey="label"
                                interval={0}
                                height={34}
                                {...axisProps}
                                tick={<DayTick data={days} labelEvery={tickInterval + 1} />}
                            />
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
                                    fill={viz.ink}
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
                            <XAxis
                                dataKey="label"
                                interval={0}
                                height={34}
                                {...axisProps}
                                tick={<DayTick data={days} labelEvery={tickInterval + 1} />}
                            />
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
                                    fill={viz.ink}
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

                    <ChartCard
                        title="How the average changed"
                        subtitle={
                            summary.averageTrend === null
                                ? 'Day on day move in the 7 day average'
                                : `Day on day move in the 7 day average · ${formatDelta(summary.averageTrend)} across the range`
                        }
                    >
                        <BarChart data={days} margin={{ top: 20, right: 16, bottom: 0, left: 0 }} barCategoryGap={2}>
                            <CartesianGrid stroke={viz.grid} vertical={false} />
                            <XAxis
                                dataKey="label"
                                interval={0}
                                height={34}
                                {...axisProps}
                                tick={<DayTick data={days} labelEvery={tickInterval + 1} />}
                            />
                            <YAxis width={56} tickFormatter={formatDelta} {...axisProps} />
                            <Tooltip
                                cursor={{ fill: 'rgba(11,11,11,0.04)' }}
                                content={<AverageChangeTooltip />}
                            />
                            <ReferenceLine y={0} stroke={viz.axis} strokeWidth={1.5} />
                            <Bar dataKey="rollingChange" name="change" maxBarSize={24} isAnimationActive={false}>
                                {days.map((day) => (
                                    <Cell
                                        key={day.date}
                                        fill={(day.rollingChange ?? 0) >= 0 ? viz.up : viz.down}
                                    />
                                ))}
                                <LabelList
                                    dataKey="rollingChange"
                                    content={<ChangeLabel peakIndex={biggestChangeIndex} />}
                                />
                            </Bar>
                        </BarChart>
                    </ChartCard>

                    <div className="flex flex-wrap gap-3">
                        <StatTile
                            label="Average trend"
                            value={formatDelta(summary.averageTrend)}
                            hint="End of range vs start"
                        />
                        <StatTile
                            label="Biggest daily move"
                            value={summary.biggestChange ? formatDelta(summary.biggestChange.change) : '—'}
                            hint={summary.biggestChange?.label ?? 'No change in range'}
                        />
                    </div>
                </div>

                <h2 className="mt-8 text-base font-semibold text-gray-900">Daily routine</h2>
                <p className="mt-0.5 text-xs text-gray-500">
                    When the working day starts and ends, and how that window moves over the range
                </p>

                <div className="mt-4 flex flex-wrap gap-3">
                    <StatTile
                        label="Typical start"
                        value={formatClock(routineSummary.averageStart)}
                        hint={`${routineSummary.daysLogged} days with activity`}
                    />
                    <StatTile
                        label="Typical end"
                        value={formatClock(routineSummary.averageEnd)}
                        hint={
                            routineSummary.averageSpan !== null
                                ? `${formatHours(routineSummary.averageSpan)} window`
                                : 'Nothing logged'
                        }
                    />
                    <StatTile
                        label="Earliest start"
                        value={formatClock(routineSummary.earliestStart?.hour)}
                        hint={routineSummary.earliestStart?.label ?? 'Nothing logged'}
                    />
                    <StatTile
                        label="Latest end"
                        value={formatClock(routineSummary.latestEnd?.hour)}
                        hint={routineSummary.latestEnd?.label ?? 'Nothing logged'}
                    />
                    <StatTile
                        label="Start drifted"
                        value={formatShift(routineSummary.startShift)}
                        hint="Second half vs first half of range"
                    />
                    <StatTile
                        label="End drifted"
                        value={formatShift(routineSummary.endShift)}
                        hint="Second half vs first half of range"
                    />
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4">
                    <ChartCard
                        title="Working window per day"
                        subtitle="From the first activity started to the last activity finished"
                    >
                        <BarChart data={routine} margin={{ top: 20, right: 16, bottom: 0, left: 0 }} barCategoryGap={2}>
                            <defs>
                                <linearGradient id="routineWindow" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor={viz.end} />
                                    <stop offset="100%" stopColor={viz.start} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid stroke={viz.grid} vertical={false} />
                            <XAxis
                                dataKey="label"
                                interval={0}
                                height={34}
                                {...axisProps}
                                tick={<DayTick data={routine} labelEvery={tickInterval + 1} />}
                            />
                            <YAxis
                                width={52}
                                domain={clockDomain}
                                ticks={clockTicks}                                tickFormatter={formatClock}
                                {...axisProps}
                            />
                            <Tooltip cursor={{ fill: 'rgba(11,11,11,0.04)' }} content={<RoutineTooltip />} />
                            {routineSummary.averageStart !== null && (
                                <ReferenceLine
                                    y={routineSummary.averageStart}
                                    stroke={viz.inkSecondary}
                                    strokeWidth={1.5}
                                    strokeDasharray="6 4"
                                >
                                    <Label
                                        value={`Typical start ${formatClock(routineSummary.averageStart)}`}
                                        position="insideBottomRight"
                                        fill={viz.ink}
                                        fontSize={11}
                                    />
                                </ReferenceLine>
                            )}
                            {routineSummary.averageEnd !== null && (
                                <ReferenceLine
                                    y={routineSummary.averageEnd}
                                    stroke={viz.inkSecondary}
                                    strokeWidth={1.5}
                                    strokeDasharray="6 4"
                                >
                                    <Label
                                        value={`Typical end ${formatClock(routineSummary.averageEnd)}`}
                                        position="insideTopRight"
                                        fill={viz.ink}
                                        fontSize={11}
                                    />
                                </ReferenceLine>
                            )}
                            <Bar
                                dataKey="span"
                                name="working window"
                                fill="url(#routineWindow)"
                                maxBarSize={18}
                                radius={4}
                                isAnimationActive={false}
                            />
                        </BarChart>
                    </ChartCard>

                    <ChartCard
                        title="How the routine shifts"
                        subtitle="Rolling 7 day average of the first start and the last end of the day"
                    >
                        <LineChart data={routine} margin={{ top: 20, right: 16, bottom: 0, left: 0 }}>
                            <CartesianGrid stroke={viz.grid} vertical={false} />
                            <XAxis
                                dataKey="label"
                                interval={0}
                                height={34}
                                {...axisProps}
                                tick={<DayTick data={routine} labelEvery={tickInterval + 1} />}
                            />
                            <YAxis
                                width={52}
                                domain={clockDomain}
                                ticks={clockTicks}                                tickFormatter={formatClock}
                                {...axisProps}
                            />
                            <Tooltip
                                cursor={{ stroke: viz.axis, strokeWidth: 1 }}
                                content={<ChartTooltip format={formatClock} />}
                            />
                            <Line
                                type="monotone"
                                dataKey="endAverage"
                                name="ends around"
                                stroke={viz.end}
                                strokeWidth={2}
                                strokeLinecap="round"
                                dot={false}
                                connectNulls
                                activeDot={{ r: 4, strokeWidth: 2, stroke: viz.surface }}
                                isAnimationActive={false}
                            />
                            <Line
                                type="monotone"
                                dataKey="startAverage"
                                name="starts around"
                                stroke={viz.start}
                                strokeWidth={2}
                                strokeLinecap="round"
                                dot={false}
                                connectNulls
                                activeDot={{ r: 4, strokeWidth: 2, stroke: viz.surface }}
                                isAnimationActive={false}
                            />
                        </LineChart>
                    </ChartCard>
                </div>

                <details className="mt-4 rounded-md border border-gray-200 bg-white p-4">
                    <summary className="cursor-pointer text-sm font-medium text-gray-900">Show routine table</summary>
                    <div className="mt-3 overflow-x-auto">
                        <table className="w-full border-collapse text-sm tabular-nums">
                            <thead>
                                <tr className="border-b border-gray-200 text-left text-xs font-medium text-gray-500">
                                    <th className="p-2">Day</th>
                                    <th className="p-2">First start</th>
                                    <th className="p-2">Last end</th>
                                    <th className="p-2">Window</th>
                                </tr>
                            </thead>
                            <tbody>
                                {routine.map((day) => (
                                    <tr key={day.date} className="border-b border-gray-100">
                                        <td className="p-2 whitespace-nowrap text-gray-900">
                                            {day.date} · {day.weekday}
                                        </td>
                                        <td className="p-2 text-gray-900">{formatClock(day.start)}</td>
                                        <td className="p-2 text-gray-900">{formatClock(day.end)}</td>
                                        <td className="p-2 text-gray-900">
                                            {day.hoursSpan === null ? '—' : formatHours(day.hoursSpan)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </details>

                <details className="mt-4 rounded-md border border-gray-200 bg-white p-4">
                    <summary className="cursor-pointer text-sm font-medium text-gray-900">Show data table</summary>
                    <div className="mt-3 overflow-x-auto">
                        <table className="w-full border-collapse text-sm tabular-nums">
                            <thead>
                                <tr className="border-b border-gray-200 text-left text-xs font-medium text-gray-500">
                                    <th className="p-2">Day</th>
                                    <th className="p-2">Hours worked</th>
                                    <th className="p-2">Activities completed</th>
                                    <th className="p-2">7 day total</th>
                                    <th className="p-2">7 day average</th>
                                    <th className="p-2">Change vs day before</th>
                                </tr>
                            </thead>
                            <tbody>
                                {days.map((day) => (
                                    <tr key={day.date} className="border-b border-gray-100">
                                        <td className="p-2 whitespace-nowrap text-gray-900">{day.date}</td>
                                        <td className="p-2 text-gray-900">{formatHours(day.hours)}</td>
                                        <td className="p-2 text-gray-900">{day.activities}</td>
                                        <td className="p-2 text-gray-900">{formatHours(day.rollingTotal)}</td>
                                        <td className="p-2 text-gray-900">{formatHours(day.rollingAverage)}</td>
                                        <td className="p-2 text-gray-900">{formatDelta(day.rollingChange)}</td>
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
