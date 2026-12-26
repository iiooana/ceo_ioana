import { router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import AppLayout from '../../Layouts/AppLayout.jsx';
import { toDatetimeLocalValue, formatDateTime } from '../../Utils/toDatetimeLocalValue.js';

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

function FilterBar({ filters }) {
    const { errors } = usePage().props;
    const [from, setFrom] = useState(filters.from ? toDateValue(filters.from) : '');
    const [to, setTo] = useState(filters.to ? toDateValue(filters.to) : '');

    function applyFilters(changes) {
        const next = { from, to, archived: filters.archived, completed: filters.completed, ...changes };

        router.get('/goals', {
            from: next.from || undefined,
            to: next.to || undefined,
            archived: next.archived || undefined,
            completed: next.completed || undefined,
        }, {
            preserveScroll: true,
            preserveState: true,
            replace: true,
        });
    }

    function reset() {
        setFrom('');
        setTo('');

        router.get('/goals', {}, { preserveScroll: true, preserveState: true, replace: true });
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

            <label htmlFor="archived" className="flex items-center gap-2">
                <input id="archived" type="checkbox"
                       checked={filters.archived}
                       onChange={(e) => applyFilters({ archived: e.target.checked })}/>
                Show archived
            </label>

            <label htmlFor="completed" className="flex items-center gap-2">
                <input id="completed" type="checkbox"
                       checked={filters.completed}
                       onChange={(e) => applyFilters({ completed: e.target.checked })}/>
                Show completed
            </label>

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

    const { data, setData, post, put, processing, errors, reset, transform } = useForm({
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

function DurationBar({ goal }) {
    if (!goal.estimated_duration) {
        return <span className="text-sm text-gray-500">{formatMinutes(goal.tracked_duration)} tracked</span>;
    }

    const percentage = Math.min(100, Math.round((goal.tracked_duration / goal.estimated_duration) * 100));
    const isOver = goal.tracked_duration > goal.estimated_duration;

    return (
        <div className="w-40">
            <div className="flex items-baseline justify-between text-sm text-gray-500">
                <span className={isOver ? 'font-medium text-amber-700' : undefined}>
                    {formatMinutes(goal.tracked_duration)}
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

function SortableGoal({ goal, position, timezone, isEditing, onEdit, onCancelEdit, onChange }) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: goal.id });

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
        <li ref={setNodeRef} style={style} className="bg-white px-4 py-2">
            <div className="flex items-baseline justify-between gap-4">
                <h3 className="flex items-baseline gap-2 font-medium text-gray-900">
                    <button type="button" {...attributes} {...listeners}
                            className="transparent cursor-grab touch-none px-1 text-gray-400 active:cursor-grabbing"
                            aria-label={`Reorder ${goal.name}`}>
                        ⠿
                    </button>
                    {position}) {goal.name}
                    {goal.completed_at && (
                        <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">Completed</span>
                    )}
                    {goal.is_archived && (
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">Archived</span>
                    )}
                </h3>

                <div className="flex items-center gap-4">
                    <span className="text-sm text-gray-500">
                        {formatDateTime(goal.starts_at, timezone)} &ndash; {formatDateTime(goal.ends_at, timezone)}
                    </span>
                    <span className="text-sm text-gray-500">
                        {goal.activities_count} {goal.activities_count === 1 ? 'activity' : 'activities'}
                    </span>
                    <DurationBar goal={goal}/>
                    <button type="button" className="transparent"
                            onClick={() => onChange(goal, { completed_at: goal.completed_at ? null : new Date().toISOString() })}>
                        {goal.completed_at ? 'Reopen' : 'Complete'}
                    </button>
                    <button type="button" className="transparent"
                            onClick={() => onChange(goal, { is_archived: !goal.is_archived })}>
                        {goal.is_archived ? 'Unarchive' : 'Archive'}
                    </button>
                    <button type="button" onClick={() => onEdit(goal)} className="transparent p-2 text-black">Edit</button>
                </div>
            </div>

            {goal.description && (
                <div className="mt-1 line-clamp-4 whitespace-pre-line pl-8 text-sm text-gray-600">{goal.description}</div>
            )}
        </li>
    );
}

export default function Index({ goals, filters }) {
    const { timezone } = usePage().props;
    const [showForm, setShowForm] = useState(false);
    const [editingGoal, setEditingGoal] = useState(null);
    const [orderedGoals, setOrderedGoals] = useState(goals);

    useEffect(() => setOrderedGoals(goals), [goals]);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );

    function handleDragEnd({ active, over }) {
        if (!over || active.id === over.id) {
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

            <FilterBar filters={filters}/>

            {showForm && !editingGoal && <GoalForm onCancel={closeForm}/>}

            {orderedGoals.length === 0 ? (
                <p className="mt-4">No goals yet.</p>
            ) : (
                <DndContext sensors={sensors} collisionDetection={closestCenter}
                            modifiers={[restrictToVerticalAxis, restrictToParentElement]}
                            onDragEnd={handleDragEnd}>
                    <SortableContext items={orderedGoals.map((goal) => goal.id)} strategy={verticalListSortingStrategy}>
                        <ul className="mt-4 divide-y divide-gray-200 rounded-md border border-gray-200">
                            {orderedGoals.map((goal, index) => (
                                <SortableGoal key={goal.id}
                                              goal={goal}
                                              position={index + 1}
                                              timezone={timezone}
                                              isEditing={editingGoal?.id === goal.id}
                                              onEdit={openEditForm}
                                              onCancelEdit={closeForm}
                                              onChange={changeGoal}/>
                            ))}
                        </ul>
                    </SortableContext>
                </DndContext>
            )}
        </AppLayout>
    );
}
