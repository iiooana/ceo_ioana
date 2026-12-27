import { Link, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import AppLayout from '../../Layouts/AppLayout';
import DiaryTabs from '../../Components/DiaryTabs.jsx';
import Pagination from '../../Components/Pagination.jsx';
import { useUnsavedChangesWarning } from '../../Utils/useUnsavedChangesWarning.js';

function toDateValue(date) {
    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0'),
    ].join('-');
}

function formatDate(date) {
    return new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
    });
}

function dateTile(date) {
    const parsed = new Date(`${date}T00:00:00`);

    return {
        day: parsed.toLocaleDateString('en-GB', { day: 'numeric' }),
        month: parsed.toLocaleDateString('en-GB', { month: 'short' }),
    };
}

function monthLabel(date) {
    return new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

function groupByMonth(diaries) {
    return diaries.reduce((months, diary) => {
        const label = monthLabel(diary.date);
        const current = months[months.length - 1];

        if (current && current.label === label) {
            current.entries.push(diary);
        } else {
            months.push({ label, entries: [diary] });
        }

        return months;
    }, []);
}

function relativeLabel(date) {
    const today = toDateValue(new Date());

    if (date === today) {
        return 'Today';
    }

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    return date === toDateValue(yesterday) ? 'Yesterday' : null;
}

const STATUS_LABELS = {
    active: 'Active',
    deleted: 'Deleted',
};

function FilterBar({ filters, statuses, defaultRangeDays }) {
    const { errors } = usePage().props;
    const [from, setFrom] = useState(filters.from);
    const [to, setTo] = useState(filters.to);

    useEffect(() => {
        setFrom(filters.from);
        setTo(filters.to);
    }, [filters.from, filters.to]);

    const selected = filters.status;
    const showsAll = statuses.every((status) => selected.includes(status));
    const isDefaultStatus = selected.length === 1 && selected[0] === 'active';

    function applyFilters(changes) {
        const next = { from, to, status: selected, range: filters.range, ...changes };

        router.get('/diaries', {
            from: next.range === 'custom' ? next.from || undefined : undefined,
            to: next.range === 'custom' ? next.to || undefined : undefined,
            status: next.status.length === 1 && next.status[0] === 'active' ? undefined : next.status,
            all: next.range === 'all' ? 1 : undefined,
        }, {
            preserveScroll: true,
            preserveState: true,
            replace: true,
        });
    }

    function applyRange(range) {
        setFrom('');
        setTo('');

        applyFilters({ range, from: '', to: '' });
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

        router.get('/diaries', {}, { preserveScroll: true, preserveState: true, replace: true });
    }

    return (
        <div className="my-4 flex flex-wrap items-end gap-x-6 gap-y-4 rounded-lg border border-gray-200 bg-white px-4 py-3 shadow-sm">
            <div>
                <span className="block text-xs font-medium uppercase tracking-wide text-gray-500">Range</span>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                    <button type="button"
                            className={`chip ${filters.range === 'default' ? 'chip-on' : ''}`}
                            onClick={() => applyRange('default')}>
                        Last {defaultRangeDays} days
                    </button>
                    <button type="button"
                            className={`chip ${filters.range === 'all' ? 'chip-on' : ''}`}
                            onClick={() => applyRange('all')}>
                        All time
                    </button>
                    {filters.range === 'custom' && (
                        <span className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-medium text-white">
                            Custom
                        </span>
                    )}
                </div>
            </div>

            <div>
                <label htmlFor="from" className="block text-xs uppercase tracking-wide text-gray-500">From</label>
                <input id="from" type="date"
                       value={from}
                       onChange={(event) => {
                           setFrom(event.target.value);
                           applyFilters({ from: event.target.value, range: 'custom' });
                       }}
                       className="mt-1" />
            </div>

            <div>
                <label htmlFor="to" className="block text-xs uppercase tracking-wide text-gray-500">To</label>
                <input id="to" type="date"
                       value={to}
                       onChange={(event) => {
                           setTo(event.target.value);
                           applyFilters({ to: event.target.value, range: 'custom' });
                       }}
                       className="mt-1" />
            </div>

            <div>
                <span className="block text-xs font-medium uppercase tracking-wide text-gray-500">Status</span>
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

            {(errors.from || errors.to || errors.restore) && (
                <p className="w-full error">{errors.from ?? errors.to ?? errors.restore}</p>
            )}
        </div>
    );
}

function DiaryForm({ selectableComponents, onCancel }) {
    const { data, setData, post, processing, errors, isDirty } = useForm({
        date: toDateValue(new Date()),
        description: '',
        question_component_ids: [],
    });

    useUnsavedChangesWarning(isDirty && !processing);

    function toggleComponent(id) {
        setData(
            'question_component_ids',
            data.question_component_ids.includes(id)
                ? data.question_component_ids.filter((selected) => selected !== id)
                : [...data.question_component_ids, id],
        );
    }

    function submit(event) {
        event.preventDefault();
        post('/diaries');
    }

    return (
        <form onSubmit={submit} className="my-4 rounded-md border border-gray-200 bg-white p-4">
            <div className="grid grid-cols-2 gap-6">
                <div>
                    <label htmlFor="date" className="block">Date</label>
                    <input id="date" type="date"
                           value={data.date}
                           onChange={(event) => setData('date', event.target.value)}
                           className="mt-1" />
                    {errors.date && <p className="mt-1 error">{errors.date}</p>}
                </div>
            </div>

            <div className="mt-4">
                <label htmlFor="description" className="block">Description</label>
                <textarea id="description" rows="4"
                          value={data.description}
                          onChange={(event) => setData('description', event.target.value)}
                          className="mt-1 block w-full rounded-md border border-gray-300 p-2 shadow-sm sm:text-sm" />
                {errors.description && <p className="mt-1 error">{errors.description}</p>}
            </div>

            <div className="mt-4">
                <span className="text-sm font-medium text-gray-700">Question groups</span>

                {selectableComponents.length === 0 ? (
                    <p className="mt-1">
                        No groups yet. <Link href="/diaries/questions" className="text-indigo-600">Create one</Link>.
                    </p>
                ) : (
                    <div className="mt-2 flex flex-wrap gap-2">
                        {selectableComponents.map((component) => (
                            <button key={component.id} type="button"
                                    onClick={() => toggleComponent(component.id)}
                                    className={`chip ${data.question_component_ids.includes(component.id) ? 'chip-on' : ''}`}>
                                {component.name} ({component.questions.length})
                            </button>
                        ))}
                    </div>
                )}
                {errors.question_component_ids && <p className="mt-1 error">{errors.question_component_ids}</p>}
            </div>

            <div className="mt-4 flex justify-end gap-2">
                <button type="button" onClick={onCancel} className="cancel">Cancel</button>
                <button type="submit" disabled={processing}>Save</button>
            </div>
        </form>
    );
}

export default function Index({ diaries, selectableComponents, filters, statuses, defaultRangeDays }) {
    const [showForm, setShowForm] = useState(false);

    const entries = diaries.data;
    const months = useMemo(() => groupByMonth(entries), [entries]);

    return (
        <AppLayout>
            <div className="flex items-center justify-between">
                <h1>Diary</h1>

                {!showForm && (
                    <button type="button" onClick={() => setShowForm(true)}>Add Entry</button>
                )}
            </div>

            <DiaryTabs counts={{ '/diaries': diaries.total }} />

            <FilterBar filters={filters} statuses={statuses} defaultRangeDays={defaultRangeDays} />

            {showForm && (
                <DiaryForm selectableComponents={selectableComponents} onCancel={() => setShowForm(false)} />
            )}

            {entries.length === 0 ? (
                <div className="mt-6 rounded-lg border border-dashed border-gray-300 bg-white p-10 text-center">
                    <p className="font-medium text-gray-900">No diary entries match these filters</p>
                    <p className="mt-1">
                        {filters.range === 'default'
                            ? `Only the last ${defaultRangeDays} days are shown — try “All time”.`
                            : 'Change the date range or status, or start a new entry.'}
                    </p>
                    {!showForm && (
                        <button type="button" className="mt-4" onClick={() => setShowForm(true)}>Add Entry</button>
                    )}
                </div>
            ) : (
                months.map((month) => (
                    <section key={month.label} className="mt-6">
                        <div className="flex items-baseline justify-between gap-3 px-1">
                            <h2 className="text-sm font-semibold text-gray-900 first-letter:uppercase">{month.label}</h2>
                            <span className="text-xs text-gray-400">
                                {month.entries.length} {month.entries.length === 1 ? 'entry' : 'entries'}
                            </span>
                        </div>

                        <ul className="mt-2 divide-y divide-gray-100 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
                            {month.entries.map((diary) => {
                                const tile = dateTile(diary.date);
                                const relative = relativeLabel(diary.date);
                                const progress = diary.questions_count > 0
                                    ? Math.round((diary.answered_count / diary.questions_count) * 100)
                                    : 0;

                                return (
                                    <li key={diary.id}
                                        className={`group relative flex items-center gap-4 px-4 py-3 ${diary.deleted_at ? 'bg-gray-50' : 'hover:bg-gray-50/80'}`}>
                                        <div className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg ${
                                            diary.deleted_at ? 'bg-gray-100 text-gray-400' : 'bg-indigo-50 text-indigo-700'
                                        }`}>
                                            <span className="text-base font-semibold leading-none tabular-nums">{tile.day}</span>
                                            <span className="mt-0.5 text-[10px] font-medium uppercase">{tile.month}</span>
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                {diary.deleted_at ? (
                                                    <span className="font-medium text-gray-400 first-letter:uppercase">
                                                        {formatDate(diary.date)}
                                                    </span>
                                                ) : (
                                                    <Link href={`/diaries/${diary.id}`}
                                                          className="font-medium text-gray-900 first-letter:uppercase before:absolute before:inset-0 hover:text-indigo-600">
                                                        {formatDate(diary.date)}
                                                    </Link>
                                                )}
                                                {relative && !diary.deleted_at && (
                                                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                                                        {relative}
                                                    </span>
                                                )}
                                                {diary.deleted_at && (
                                                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                                                        deleted {diary.deleted_at}
                                                    </span>
                                                )}
                                            </div>

                                            {diary.groups.length > 0 && (
                                                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                                    {diary.groups.slice(0, 3).map((group) => (
                                                        <span key={group}
                                                              className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">
                                                            {group}
                                                        </span>
                                                    ))}
                                                    {diary.groups.length > 3 && (
                                                        <span className="text-xs text-gray-400">
                                                            +{diary.groups.length - 3}
                                                        </span>
                                                    )}
                                                </div>
                                            )}

                                            {diary.description && (
                                                <p title={diary.description}
                                                   className="mt-1 line-clamp-3 whitespace-pre-line text-gray-600">
                                                    {diary.description}
                                                </p>
                                            )}
                                        </div>

                                        {diary.questions_count > 0 && (
                                            <div className="hidden shrink-0 flex-col items-end gap-1 sm:flex">
                                                <span className="text-xs font-medium text-gray-500 tabular-nums">
                                                    {diary.answered_count}/{diary.questions_count} answered
                                                </span>
                                                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-gray-100">
                                                    <div className={`h-full rounded-full ${progress === 100 ? 'bg-emerald-500' : 'bg-indigo-500'}`}
                                                         style={{ width: `${progress}%` }} />
                                                </div>
                                            </div>
                                        )}

                                        {diary.deleted_at ? (
                                            <button type="button" className="action reopen relative shrink-0"
                                                    onClick={() => router.put(`/diaries/${diary.id}/restore`, {}, { preserveScroll: true })}>
                                                Restore
                                            </button>
                                        ) : (
                                            <span className="shrink-0 text-gray-300 group-hover:text-indigo-500">›</span>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                ))
            )}

            <Pagination paginator={diaries} />
        </AppLayout>
    );
}
