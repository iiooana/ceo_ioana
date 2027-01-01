import { router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import AppLayout from '../../Layouts/AppLayout.jsx';
import ActivityForm from '../../Components/ActivityForm.jsx';
import { toDatetimeLocalValue, formatDateTime } from '../../Utils/toDatetimeLocalValue.js';
import { useUnsavedChangesWarning } from '../../Utils/useUnsavedChangesWarning.js';
import { DEFAULT_BASE_COLOR, colorScale, normalizeHex, readableTextOn } from '../../Utils/colorShades.js';

function formatMinutes(minutes) {
    if (!minutes) {
        return '0h';
    }

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    if (hours === 0) {
        return `${remainingMinutes}m`;
    }

    if (remainingMinutes === 0) {
        return `${hours}h`;
    }

    return `${hours}h ${remainingMinutes}m`;
}

function toDateValue(value) {
    return value ? new Date(value).toISOString().slice(0, 10) : '';
}

const DEFAULT_STARTS_TIME = '00:01';
const DEFAULT_ENDS_TIME = '23:59';
const HOURS_PER_DAY = 8;

function splitDateTime(value, defaultTime) {
    if (!value) {
        return { date: '', time: defaultTime };
    }

    const local = toDatetimeLocalValue(new Date(value));

    return { date: local.slice(0, 10), time: local.slice(11, 16) };
}

function combineDateTime(date, time, defaultTime) {
    return date ? `${date}T${time || defaultTime}` : null;
}

function dateAfterDays(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);

    return date;
}

function dateInDays(days) {
    return toDatetimeLocalValue(dateAfterDays(days)).slice(0, 10);
}

function startOfDay(value) {
    const date = new Date(value);

    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function daysBetween(from, to) {
    return Math.round((startOfDay(to) - startOfDay(from)) / 86400000);
}

function daysUntil(value) {
    return daysBetween(new Date(), value);
}

const STATUS_LABELS = {
    active: 'Active',
    completed: 'Completed',
    archived: 'Archived',
    archived_completed: 'Archived + completed',
};

function FilterBar({ filters, statuses }) {
    const { errors } = usePage().props;
    const [from, setFrom] = useState(filters.from ? toDateValue(filters.from) : '');
    const [to, setTo] = useState(filters.to ? toDateValue(filters.to) : '');

    const selected = filters.status;
    const showsAll = statuses.every((status) => selected.includes(status));
    const isDefaultStatus = selected.length === 1 && selected[0] === 'active';

    function applyFilters(changes) {
        const next = { from, to, status: selected, sort: filters.sort, ...changes };

        router.get('/goals', {
            goal_id: undefined,
            from: next.from || undefined,
            to: next.to || undefined,
            status: next.status.length === 1 && next.status[0] === 'active' ? undefined : next.status,
            sort: next.sort === 'start' ? undefined : next.sort,
        }, {
            preserveScroll: true,
            preserveState: true,
            replace: true,
        });
    }

    function toggleStatus(status) {
        const next = selected.includes(status)
            ? selected.filter((value) => value !== status)
            : [...selected, status];

        applyFilters({ status: next.length === 0 ? ['active'] : next });
    }

    function reset() {
        setFrom('');
        setTo('');

        router.get('/goals', {}, { preserveScroll: true, preserveState: true, replace: true });
    }

    if (filters.goal_id) {
        return (
            <div className="my-4 flex flex-wrap items-center justify-between gap-4 rounded-md border border-indigo-200 bg-indigo-50 p-4">
                <p className="text-sm text-indigo-800">Showing a single goal, linked from an activity.</p>
                <button type="button" className="chip" onClick={reset}>Show all goals</button>
            </div>
        );
    }

    return (
        <div className="my-4 flex flex-wrap items-end gap-4 rounded-md border border-gray-200 bg-white p-4">
            <div>
                <label htmlFor="from" className="block">From</label>
                <input id="from" type="date"
                       value={from}
                       onChange={(e) => {
                           setFrom(e.target.value);
                           applyFilters({ from: e.target.value });
                       }}
                       className="mt-1"/>
            </div>

            <div>
                <label htmlFor="to" className="block">To</label>
                <input id="to" type="date"
                       value={to}
                       onChange={(e) => {
                           setTo(e.target.value);
                           applyFilters({ to: e.target.value });
                       }}
                       className="mt-1"/>
            </div>

            <div>
                <label htmlFor="sort" className="block">Sort by</label>
                <select id="sort"
                        value={filters.sort}
                        onChange={(e) => applyFilters({ sort: e.target.value })}
                        className="mt-1">
                    <option value="start">Start date</option>
                    <option value="order">My order</option>
                    <option value="updated">Last updated</option>
                    <option value="created">Last created</option>
                </select>
            </div>

            <div>
                <span className="block text-sm font-medium text-gray-700">Status (any of)</span>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                    <button type="button"
                            className={`chip ${showsAll ? 'chip-on' : ''}`}
                            onClick={() => applyFilters({ status: showsAll ? ['active'] : statuses })}>
                        All
                    </button>

                    {statuses.map((status) => (
                        <button key={status} type="button"
                                className={`chip ${selected.includes(status) ? 'chip-on' : ''}`}
                                onClick={() => toggleStatus(status)}>
                            {STATUS_LABELS[status]}
                        </button>
                    ))}

                    {!isDefaultStatus && (
                        <button type="button"
                                className="transparent text-gray-500 hover:text-gray-700"
                                onClick={() => applyFilters({ status: ['active'] })}>
                            Clear
                        </button>
                    )}
                </div>
            </div>

            <button type="button" onClick={reset} className="transparent ml-auto">Reset</button>

            {(errors.from || errors.to) && (
                <p className="w-full error">{errors.from ?? errors.to}</p>
            )}
        </div>
    );
}

function GoalForm({ goal, onCancel }) {
    const startsAt = splitDateTime(goal?.starts_at, DEFAULT_STARTS_TIME);
    const endsAt = splitDateTime(goal?.ends_at, DEFAULT_ENDS_TIME);

    const { data, setData, post, put, processing, errors, reset, transform, isDirty } = useForm({
        name: goal?.name ?? '',
        description: goal?.description ?? '',
        is_archived: goal?.is_archived ?? false,
        starts_date: startsAt.date,
        starts_time: startsAt.time,
        ends_date: endsAt.date,
        ends_time: endsAt.time,
        completed_at: goal?.completed_at ? toDatetimeLocalValue(new Date(goal.completed_at)) : '',
        order: goal?.order ?? '',
        estimated_duration: goal?.estimated_duration ? goal.estimated_duration / 60 : '',
    });

    transform(({ starts_date, starts_time, ends_date, ends_time, estimated_duration, ...data }) => ({
        ...data,
        starts_at: combineDateTime(starts_date, starts_time, DEFAULT_STARTS_TIME),
        ends_at: combineDateTime(ends_date, ends_time, DEFAULT_ENDS_TIME),
        estimated_duration: estimated_duration === '' ? null : Math.round(Number(estimated_duration) * 60),
    }));

    useUnsavedChangesWarning(isDirty && !processing);

    function clearDates() {
        setData((data) => ({
            ...data,
            starts_date: '',
            starts_time: DEFAULT_STARTS_TIME,
            ends_date: '',
            ends_time: DEFAULT_ENDS_TIME,
        }));
    }

    function submit(e) {
        e.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                onCancel();
            },
        };

        if (goal) {
            put(`/goals/${goal.id}`, options);
        } else {
            post('/goals', options);
        }
    }

    return (
        <form onSubmit={submit} className="my-4 grid grid-cols-2 gap-6 rounded-md border border-gray-200 bg-white p-4">
            <div className="col-span-2 flex justify-end gap-2">
                <button type="button" className="cancel" onClick={clearDates}>Clear dates</button>
                <button type="button" onClick={onCancel} className="cancel">Cancel</button>
                <button type="submit" disabled={processing}>Save</button>
            </div>

            <div className="col-span-2">
                <label htmlFor="name" className="block">Name</label>
                <input id="name" type="text"
                       value={data.name}
                       onChange={(e) => setData('name', e.target.value)}
                       className="mt-1"/>
                {errors.name && <p className="mt-1 error">{errors.name}</p>}
            </div>

            <div>
                <label htmlFor="starts_date" className="block">Starts at</label>
                <div className="mt-1 flex gap-2">
                    <input id="starts_date" type="date"
                           value={data.starts_date}
                           onChange={(e) => setData('starts_date', e.target.value)}/>
                    <input id="starts_time" type="time"
                           value={data.starts_time}
                           onChange={(e) => setData('starts_time', e.target.value)}
                           aria-label="Starts time"/>
                </div>
                {errors.starts_at && <p className="mt-1 error">{errors.starts_at}</p>}
            </div>

            <div>
                <label htmlFor="ends_date" className="block">Ends at</label>
                <div className="mt-1 flex gap-2">
                    <input id="ends_date" type="date"
                           value={data.ends_date}
                           onChange={(e) => setData('ends_date', e.target.value)}/>
                    <input id="ends_time" type="time"
                           value={data.ends_time}
                           onChange={(e) => setData('ends_time', e.target.value)}
                           aria-label="Ends time"/>
                </div>
                {errors.ends_at && <p className="mt-1 error">{errors.ends_at}</p>}
            </div>

            <div>
                <label htmlFor="estimated_duration" className="block">Estimated duration (hours)</label>
                <input id="estimated_duration" type="number" min="0" step="0.5"
                       value={data.estimated_duration}
                       onChange={(e) => setData('estimated_duration', e.target.value)}
                       className="mt-1"/>
                {errors.estimated_duration && <p className="mt-1 error">{errors.estimated_duration}</p>}
            </div>

            <div>
                <label htmlFor="completed_at" className="block">Completed at</label>
                <input id="completed_at" type="datetime-local"
                       value={data.completed_at}
                       onChange={(e) => setData('completed_at', e.target.value)}
                       className="mt-1"/>
                {errors.completed_at && <p className="mt-1 error">{errors.completed_at}</p>}
            </div>

            <div>
                <label htmlFor="order" className="block">Order</label>
                <input id="order" type="number" min="1"
                       value={data.order}
                       onChange={(e) => setData('order', e.target.value)}
                       className="mt-1"/>
                {errors.order && <p className="mt-1 error">{errors.order}</p>}
            </div>

            <label htmlFor="is_archived" className="flex items-end gap-2 pb-2">
                <input id="is_archived" type="checkbox"
                       checked={data.is_archived}
                       onChange={(e) => setData('is_archived', e.target.checked)}/>
                Archived
            </label>

            <div className="col-span-2">
                <label htmlFor="description" className="block">Description</label>
                <textarea id="description"
                          value={data.description}
                          onChange={(e) => setData('description', e.target.value)}
                          rows={20}
                          className="mt-1 block min-h-[70vh] w-full rounded-md border-gray-300 shadow-sm sm:text-sm"/>
                {errors.description && <p className="mt-1 error">{errors.description}</p>}
            </div>
        </form>
    );
}

function formatCountdown(minutes) {
    const days = Math.floor(minutes / 1440);
    const hours = Math.floor((minutes % 1440) / 60);

    if (days > 0) {
        return `${days}d ${hours}h`;
    }

    if (hours > 0) {
        return `${hours}h ${minutes % 60}m`;
    }

    return `${minutes}m`;
}

function formatPeriod(startsAt, endsAt, timezone, now) {
    const start = startsAt ? new Date(startsAt) : null;
    const end = endsAt ? new Date(endsAt) : null;

    if (!start && !end) {
        return 'No dates';
    }

    const day = (date) => date.toLocaleDateString(undefined, {
        timeZone: timezone,
        day: '2-digit',
        month: 'short',
        ...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
    });
    const time = (date) => date.toLocaleTimeString(undefined, {
        timeZone: timezone,
        hour: '2-digit',
        minute: '2-digit',
    });

    if (start && end) {
        return day(start) === day(end)
            ? `${day(start)}, ${time(start)} – ${time(end)}`
            : `${day(start)} ${time(start)} → ${day(end)} ${time(end)}`;
    }

    return start ? `From ${day(start)} ${time(start)}` : `Until ${day(end)} ${time(end)}`;
}

function formatAge(value, now) {
    if (!value) {
        return '—';
    }

    const minutes = Math.max(0, Math.round((now - new Date(value)) / 60000));

    if (minutes < 1) {
        return 'just now';
    }

    return `${formatCountdown(minutes)} ago`;
}

function TimeTag({ goal, now, shade }) {
    if (goal.completed_at) {
        return null;
    }

    const startsAt = goal.starts_at ? new Date(goal.starts_at) : null;
    const endsAt = goal.ends_at ? new Date(goal.ends_at) : null;

    let label = null;
    let fallbackClass = '';

    if (startsAt && startsAt > now) {
        label = `Starts in ${formatCountdown(Math.round((startsAt - now) / 60000))}`;
        fallbackClass = 'bg-sky-100 text-sky-700';
    } else if (endsAt && endsAt > now) {
        label = `${formatCountdown(Math.round((endsAt - now) / 60000))} left`;
        fallbackClass = 'bg-indigo-100 text-indigo-700';
    } else if (endsAt) {
        label = `\u26a0 Time finished ${formatCountdown(Math.round((now - endsAt) / 60000))} ago`;
        fallbackClass = 'bg-red-100 text-red-700';
    }

    if (!label) {
        return null;
    }

    return (
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${shade ? '' : fallbackClass}`}
              style={shade ? { backgroundColor: shade.color, color: readableTextOn(shade.color) } : undefined}>
            {label}
        </span>
    );
}

function DurationBar({ goal }) {
    if (!goal.estimated_duration) {
        return <div className="w-40 text-sm text-gray-600">{formatMinutes(goal.tracked_duration)}</div>;
    }

    const percentage = Math.min(100, Math.round((goal.tracked_duration / goal.estimated_duration) * 100));
    const isOver = goal.tracked_duration > goal.estimated_duration;

    const exactPercentage = Math.round((goal.tracked_duration / goal.estimated_duration) * 100);

    return (
        <div className="w-40">
            <div className="flex items-baseline justify-between text-sm text-gray-600">
                <span className={isOver ? 'font-medium text-amber-700' : undefined}>
                    {formatMinutes(goal.tracked_duration)}
                </span>
                <span className={`text-xs font-semibold ${isOver ? 'text-amber-700' : 'text-gray-900'}`}>
                    {exactPercentage}%
                </span>
                <span>{formatMinutes(goal.estimated_duration)}</span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-gray-100">
                <div className={`h-1.5 rounded-full ${isOver ? 'bg-amber-500' : 'bg-indigo-500'}`}
                     style={{ width: `${percentage}%` }}/>
            </div>
        </div>
    );
}

function ActivitiesModal({ goal, activities, goalOptions, timezone, onClose, onSaved }) {
    const [editingActivity, setEditingActivity] = useState(null);
    const isLoading = activities === undefined || goalOptions === undefined;

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-6"
             onClick={onClose}>
            <div className="w-full max-w-3xl rounded-lg bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-start justify-between gap-4 border-b border-gray-200 p-4">
                    <div>
                        <h2 className="text-lg font-medium text-gray-900">{goal.name}</h2>
                        <p>{goal.activities_count} {goal.activities_count === 1 ? 'activity' : 'activities'}</p>
                    </div>
                    <button type="button" className="cancel" onClick={onClose}>Close</button>
                </div>

                <div className="max-h-[70vh] overflow-y-auto p-4">
                    {isLoading && (
                        <ul className="space-y-2">
                            {[0, 1, 2].map((row) => (
                                <li key={row} className="animate-pulse rounded-md border border-gray-200 p-4">
                                    <div className="h-4 w-1/3 rounded bg-gray-200"/>
                                    <div className="mt-2 h-3 w-1/2 rounded bg-gray-100"/>
                                </li>
                            ))}
                        </ul>
                    )}

                    {!isLoading && activities.length === 0 && <p>No activities linked to this goal yet.</p>}

                    {!isLoading && activities.length > 0 && (
                        <ul className="divide-y divide-gray-200 rounded-md border border-gray-200">
                            {activities.map((activity) => (
                                <li key={activity.id} className="p-4">
                                    {editingActivity?.id === activity.id ? (
                                        <ActivityForm activity={activity}
                                                      goals={goalOptions}
                                                      submitOptions={{ preserveState: true, preserveScroll: true }}
                                                      onSaved={onSaved}
                                                      onCancel={() => setEditingActivity(null)}/>
                                    ) : (
                                        <>
                                            <div className="flex items-baseline justify-between gap-4">
                                                <h3 className="font-medium text-gray-900">{activity.title}</h3>
                                                <div className="flex items-center gap-3">
                                                    <span className="whitespace-nowrap text-sm text-gray-500">
                                                        {formatDateTime(activity.starts_at, timezone)}
                                                    </span>
                                                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                                                        {activity.ends_at
                                                            ? formatMinutes(Math.round((new Date(activity.ends_at) - new Date(activity.starts_at)) / 60000))
                                                            : 'running'}
                                                    </span>
                                                    <button type="button" className="action edit"
                                                            onClick={() => setEditingActivity(activity)}>
                                                        Edit
                                                    </button>
                                                </div>
                                            </div>

                                            {activity.description && (
                                                <div className="mt-1 line-clamp-4 whitespace-pre-line text-sm text-gray-600">
                                                    {activity.description}
                                                </div>
                                            )}
                                        </>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
}

function startsInDaysValue(goal) {
    if (!goal.starts_at) {
        return '1';
    }

    return String(Math.max(0, daysUntil(goal.starts_at)));
}

function durationHoursValue(goal) {
    return goal.estimated_duration ? String(goal.estimated_duration / 60) : '';
}

function daysForHours(hours) {
    return Math.max(1, Math.ceil(hours / HOURS_PER_DAY));
}

function startBucket(goal) {
    return goal.starts_at ? Math.max(0, daysUntil(goal.starts_at)) : null;
}

function bucketLabel(days) {
    if (days === 0) {
        return 'starts today';
    }

    if (days === 1) {
        return 'starts tomorrow';
    }

    return `starts in ${days} days`;
}

function dayLabel(days) {
    if (days === 0) {
        return 'today';
    }

    if (days === 1) {
        return 'tomorrow';
    }

    return dateAfterDays(days).toLocaleDateString(undefined, { day: '2-digit', month: 'short' });
}

function GoalSchedule({ goal, onChange }) {
    const savedDays = startsInDaysValue(goal);
    const savedHours = durationHoursValue(goal);

    const [days, setDays] = useState(savedDays);
    const [hours, setHours] = useState(savedHours);

    useEffect(() => {
        setDays(startsInDaysValue(goal));
        setHours(durationHoursValue(goal));
    }, [goal.starts_at, goal.estimated_duration]);

    const parsedDays = Number(days);
    const parsedHours = hours === '' ? 0 : Number(hours);
    const isValid = days !== '' && Number.isInteger(parsedDays) && parsedDays >= 0
        && Number.isFinite(parsedHours) && parsedHours >= 0;
    const isChanged = days !== savedDays || hours !== savedHours;

    const span = isValid ? daysForHours(parsedHours) : 1;
    const preview = span === 1
        ? dayLabel(parsedDays)
        : `${dayLabel(parsedDays)} → ${dayLabel(parsedDays + span - 1)}`;

    function schedule() {
        if (!isValid) {
            return;
        }

        onChange(goal, {
            starts_at: `${dateInDays(parsedDays)}T${DEFAULT_STARTS_TIME}`,
            ends_at: `${dateInDays(parsedDays + span - 1)}T${DEFAULT_ENDS_TIME}`,
            estimated_duration: parsedHours > 0 ? Math.round(parsedHours * 60) : null,
        });
    }

    const fieldClass = 'w-12 rounded border-gray-300 bg-white px-1 py-0.5 text-right text-xs tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none';

    return (
        <div className="flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs text-gray-500">
            <span>starts in</span>
            <input type="number" min="0" step="1"
                   value={days}
                   onChange={(e) => setDays(e.target.value)}
                   className={fieldClass}
                   aria-label={`Days from now for ${goal.name}`}/>
            <span>d</span>

            <span className="text-gray-300">·</span>

            <span>takes</span>
            <input type="number" min="0" step="0.5" placeholder="—"
                   value={hours}
                   onChange={(e) => setHours(e.target.value)}
                   className={fieldClass}
                   aria-label={`Estimated hours for ${goal.name}`}/>
            <span>h</span>

            <span className={`min-w-24 whitespace-nowrap text-right font-medium ${isValid ? 'text-gray-600' : 'text-gray-300'}`}>
                {isValid ? preview : '—'}
            </span>

            <button type="button"
                    className={`action ${isChanged ? 'chip-on' : 'chip'}`}
                    disabled={!isValid}
                    onClick={schedule}>
                Set dates
            </button>
        </div>
    );
}

function SortableGoal({ goal, position, timezone, now, canReorder, isEditing, shade, onEdit, onCancelEdit, onChange, onShowActivities }) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: goal.id,
        disabled: !canReorder,
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : 1,
    };

    if (isEditing) {
        return (
            <li ref={setNodeRef} style={style} className="bg-white px-4">
                <GoalForm goal={goal} onCancel={onCancelEdit}/>
            </li>
        );
    }

    return (
        <li ref={setNodeRef}
            style={{ ...style, borderLeft: `4px solid ${shade?.color ?? 'transparent'}` }}
            className="bg-white px-4 py-2">
            <div className="flex items-start justify-between gap-4">
                <h3 className="flex min-w-0 flex-1 flex-wrap items-baseline gap-2 pt-3 font-medium text-gray-900">
                    {canReorder && (
                        <button type="button" {...attributes} {...listeners}
                                className="transparent cursor-grab touch-none px-1 text-gray-400 active:cursor-grabbing"
                                aria-label={`Reorder ${goal.name}`}>
                            ⠿
                        </button>
                    )}
                    {position}) {goal.name}
                    {goal.completed_at && (
                        <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">Completed</span>
                    )}
                    {goal.is_archived && (
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">Archived</span>
                    )}
                </h3>

                <div className="flex shrink-0 items-center divide-x divide-gray-200">
                    <div className="w-24 px-4 text-right">
                        <div className="text-[10px] uppercase tracking-wide text-gray-400">Activities</div>
                        <button type="button"
                                className="transparent text-sm text-gray-900 hover:text-gray-600"
                                disabled={goal.activities_count === 0}
                                onClick={() => onShowActivities(goal)}>
                            {goal.activities_count}
                        </button>
                    </div>

                    <div className="px-4">
                        <div className="text-[10px] uppercase tracking-wide text-gray-400">Time</div>
                        <DurationBar goal={goal}/>
                    </div>

                    <div className="min-w-40 px-4 text-right">
                        <div className="text-[10px] uppercase tracking-wide text-gray-400">Status</div>
                        <div className="flex items-center justify-end">
                            <TimeTag goal={goal} now={now} shade={shade}/>
                        </div>
                    </div>
                </div>
            </div>

            <div className="mt-2 flex items-center justify-between gap-4 pl-8">
                <div className="flex items-center gap-2">
                    <button type="button" className="action archive"
                            onClick={() => onChange(goal, { is_archived: !goal.is_archived })}>
                        {goal.is_archived ? 'Unarchive' : 'Archive'}
                    </button>
                    <button type="button"
                            className={`action ${goal.completed_at ? 'reopen' : 'complete'}`}
                            onClick={() => onChange(goal, { completed_at: goal.completed_at ? null : new Date().toISOString() })}>
                        {goal.completed_at ? 'Reopen' : 'Complete'}
                    </button>

                    <span className="whitespace-nowrap text-xs text-gray-400"
                          title={`${formatDateTime(goal.starts_at, timezone)} – ${formatDateTime(goal.ends_at, timezone)}`}>
                        {formatPeriod(goal.starts_at, goal.ends_at, timezone, now)}
                    </span>

                    <span className="whitespace-nowrap text-xs text-gray-400"
                          title={`Created ${formatDateTime(goal.created_at, timezone)}`}>
                        updated {formatAge(goal.updated_at, now)}
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    <GoalSchedule goal={goal} onChange={onChange}/>
                    <button type="button" className="action edit" onClick={() => onEdit(goal)}>Edit</button>
                </div>
            </div>

            {goal.description && (
                <div className="mt-2 line-clamp-4 whitespace-pre-line pl-8 text-sm text-gray-600">{goal.description}</div>
            )}
        </li>
    );
}

export default function Index({ goals, filters, statuses, baseColor, goalActivities, goalOptions }) {
    const { timezone } = usePage().props;
    const [showForm, setShowForm] = useState(false);
    const [editingGoal, setEditingGoal] = useState(null);
    const [activitiesGoal, setActivitiesGoal] = useState(null);
    const [orderedGoals, setOrderedGoals] = useState(goals);
    const [now, setNow] = useState(() => new Date());
    const [startFilter, setStartFilter] = useState(null);

    const shades = useMemo(() => {
        const buckets = [...new Set(orderedGoals.map(startBucket).filter((days) => days !== null))].sort((a, b) => a - b);
        const scale = colorScale(normalizeHex(baseColor) ?? DEFAULT_BASE_COLOR, buckets.length);

        return new Map(buckets.map((days, index) => [days, {
            days,
            color: scale[index],
            count: orderedGoals.filter((goal) => startBucket(goal) === days).length,
        }]));
    }, [orderedGoals, baseColor, now]);

    const visibleGoals = startFilter === null
        ? orderedGoals
        : orderedGoals.filter((goal) => startBucket(goal) === startFilter);

    useEffect(() => setOrderedGoals(goals), [goals]);

    useEffect(() => {
        const intervalId = setInterval(() => setNow(new Date()), 60000);

        return () => clearInterval(intervalId);
    }, []);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );

    const canReorder = filters.sort === 'order' && startFilter === null;

    function handleDragEnd({ active, over }) {
        if (!canReorder || !over || active.id === over.id) {
            return;
        }

        const oldIndex = orderedGoals.findIndex((goal) => goal.id === active.id);
        const newIndex = orderedGoals.findIndex((goal) => goal.id === over.id);
        const reordered = arrayMove(orderedGoals, oldIndex, newIndex);

        setOrderedGoals(reordered);

        router.put('/goals/reorder', { ids: reordered.map((goal) => goal.id) }, {
            preserveScroll: true,
            preserveState: true,
            onError: () => setOrderedGoals(goals),
        });
    }

    function changeGoal(goal, changes) {
        router.put(`/goals/${goal.id}`, {
            name: goal.name,
            description: goal.description,
            is_archived: goal.is_archived,
            starts_at: goal.starts_at,
            ends_at: goal.ends_at,
            completed_at: goal.completed_at,
            order: goal.order,
            estimated_duration: goal.estimated_duration,
            ...changes,
        }, {
            preserveScroll: true,
            preserveState: true,
        });
    }

    function loadActivities(goal) {
        router.reload({
            only: ['goalActivities', 'goalOptions'],
            data: { goal: goal.id },
            preserveUrl: true,
        });
    }

    function showActivities(goal) {
        setActivitiesGoal(goal);
        loadActivities(goal);
    }

    function closeActivities() {
        setActivitiesGoal(null);
    }

    function openCreateForm() {
        setEditingGoal(null);
        setShowForm(true);
    }

    function openEditForm(goal) {
        setEditingGoal(goal);
        setShowForm(false);
    }

    function closeForm() {
        setEditingGoal(null);
        setShowForm(false);
    }

    return (
        <AppLayout>
            <div className="flex items-center justify-between">
                <h1>Goals</h1>

                {!showForm && (
                    <button type="button" onClick={openCreateForm}>Add Goal</button>
                )}
            </div>

            <FilterBar filters={filters} statuses={statuses}/>

            {shades.size > 0 && (
                <div className="my-4 flex flex-wrap items-center gap-2">
                    <button type="button"
                            className={`chip ${startFilter === null ? 'chip-on' : ''}`}
                            onClick={() => setStartFilter(null)}>
                        All starts
                    </button>

                    {[...shades.values()].map((shade) => (
                        <button key={shade.days} type="button"
                                className={`rounded-full px-3 py-1 text-xs font-medium ${startFilter === shade.days ? 'ring-2 ring-gray-900 ring-offset-1' : ''} ${startFilter !== null && startFilter !== shade.days ? 'opacity-40' : ''}`}
                                style={{ backgroundColor: shade.color, color: readableTextOn(shade.color) }}
                                onClick={() => setStartFilter(startFilter === shade.days ? null : shade.days)}>
                            {bucketLabel(shade.days)} ({shade.count})
                        </button>
                    ))}
                </div>
            )}

            {showForm && !editingGoal && <GoalForm onCancel={closeForm}/>}

            {visibleGoals.length === 0 ? (
                <p className="mt-4">No goals yet.</p>
            ) : (
                <DndContext sensors={sensors} collisionDetection={closestCenter}
                            modifiers={[restrictToVerticalAxis, restrictToParentElement]}
                            onDragEnd={handleDragEnd}>
                    <SortableContext items={visibleGoals.map((goal) => goal.id)} strategy={verticalListSortingStrategy}>
                        <ul className="mt-4 divide-y divide-gray-200 rounded-md border border-gray-200">
                            {visibleGoals.map((goal) => (
                                <SortableGoal key={goal.id}
                                              goal={goal}
                                              position={orderedGoals.indexOf(goal) + 1}
                                              timezone={timezone}
                                              now={now}
                                              canReorder={canReorder}
                                              isEditing={editingGoal?.id === goal.id}
                                              shade={shades.get(startBucket(goal))}
                                              onEdit={openEditForm}
                                              onCancelEdit={closeForm}
                                              onShowActivities={showActivities}
                                              onChange={changeGoal}/>
                            ))}
                        </ul>
                    </SortableContext>
                </DndContext>
            )}

            {activitiesGoal && (
                <ActivitiesModal goal={activitiesGoal}
                                 activities={goalActivities}
                                 goalOptions={goalOptions}
                                 timezone={timezone}
                                 onClose={closeActivities}
                                 onSaved={() => loadActivities(activitiesGoal)}/>
            )}
        </AppLayout>
    );
}
