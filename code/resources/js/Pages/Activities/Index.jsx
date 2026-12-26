import { useForm, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import AppLayout from '../../Layouts/AppLayout';
import HoursStats from '../../Components/HoursStats';
import { toDatetimeLocalValue, formatDateTime } from '../../Utils/toDatetimeLocalValue.js';


function formatDuration(startsAt, endsAt) {
    if (!startsAt || !endsAt) {
        return null;
    }

    const minutes = Math.round((new Date(endsAt) - new Date(startsAt)) / 60000);

    if (minutes < 0) {
        return null;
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

function ActivityForm({ activity, goals, onCancel }) {
    const { data, setData, post, put, processing, errors, reset } = useForm({
        goal_id: activity?.goal_id ?? '',
        title: activity?.title ?? '',
        description: activity?.description ?? '',
        starts_at: toDatetimeLocalValue(activity ? new Date(activity.starts_at) : new Date()),
        ends_at: activity?.ends_at ? toDatetimeLocalValue(new Date(activity.ends_at)) : '',
    });
    const formRef = useRef(null);

    useEffect(() => {
        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, []);

    function submit(e) {
        e.preventDefault();

        const options = {
            onSuccess: () => {
                reset();
                onCancel();
            },
        };

        if (activity) {
            put(`/activities/${activity.id}`, options);
        } else {
            post('/activities', options);
        }
    }

    return (
        <form ref={formRef} onSubmit={submit} className="mt-4 space-y-4 rounded-md border border-gray-200 bg-white p-4">
            <div>
                <label htmlFor="title" className="block">
                    Title
                </label>
                <input
                    id="title"
                    type="text"
                    value={data.title}
                    onChange={(e) => setData('title', e.target.value)}
                    className="mt-1"
                />
                {errors.title && <p className="mt-1 error">{errors.title}</p>}
            </div>

            <div>
                <label htmlFor="goal_id" className="block text-sm font-medium text-gray-700">
                    Goal
                </label>
                <select
                    id="goal_id"
                    value={data.goal_id ?? ''}
                    onChange={(e) => setData('goal_id', e.target.value)}
                    className="mt-1"
                >
                    <option value="">No goal</option>
                    {goals.map((goal) => (
                        <option key={goal.id} value={goal.id}>
                            {goal.name}
                        </option>
                    ))}
                </select>
                {errors.goal_id && <p className="mt-1 error">{errors.goal_id}</p>}
            </div>

            <div>
                <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                    Description
                </label>
                <textarea
                    id="description"
                    value={data.description}
                    onChange={(e) => setData('description', e.target.value)}
                    rows={20}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm sm:text-sm"
                />
                {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                    <label htmlFor="starts_at" className="block text-sm font-medium text-gray-700">
                        Starts at
                    </label>
                    <input
                        id="starts_at"
                        type="datetime-local"
                        value={data.starts_at}
                        onChange={(e) => setData('starts_at', e.target.value)}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm sm:text-sm"
                    />
                    {errors.starts_at && <p className="mt-1 text-sm text-red-600">{errors.starts_at}</p>}
                </div>

                <div>
                    <label htmlFor="ends_at" className="block text-sm font-medium text-gray-700">
                        Ends at
                    </label>
                    <input
                        id="ends_at"
                        type="datetime-local"
                        value={data.ends_at}
                        onChange={(e) => setData('ends_at', e.target.value)}
                        className="mt-1"
                    />
                    {errors.ends_at && <p className="mt-1 text-sm text-red-600">{errors.ends_at}</p>}
                </div>
            </div>

            <div className="flex justify-end gap-2">
                <button
                    type="button"
                    onClick={onCancel}
                    className="cancel"
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={processing} >
                    Save
                </button>
            </div>
        </form>
    );
}

export default function Index({ activities, hoursStats, goals }) {
    const { timezone } = usePage().props;
    const [showForm, setShowForm] = useState(false);
    const [editingActivity, setEditingActivity] = useState(null);
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const intervalId = setInterval(() => setNow(new Date()), 60000);

        return () => clearInterval(intervalId);
    }, []);

    function openCreateForm() {
        setEditingActivity(null);
        setShowForm(true);
    }

    function openEditForm(activity) {
        setEditingActivity(activity);
        setShowForm(true);
    }

    function closeForm() {
        setEditingActivity(null);
        setShowForm(false);
    }

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    return (
        <AppLayout>
            <div className="flex items-center justify-between">
                <h1>Activities</h1>
                {!showForm && (
                    <button
                        type="button"
                        onClick={openCreateForm} >
                        Add Activity
                    </button>
                )}
            </div>

            <HoursStats stats={hoursStats} className="mt-2" />

            {showForm && !editingActivity && <ActivityForm goals={goals} onCancel={closeForm} />}

            {activities.length === 0 ? (
                <p className="mt-4">No activities yet.</p>
            ) : (
                <ul className="mt-4 divide-y divide-gray-200 rounded-md border border-gray-200 bg-white">
                    {activities.map((activity) => (
                        <li key={activity.id} className={`p-4 bg-radial ${activity.starts_at &&
                        yesterday.getDate() === ( new Date(activity.starts_at)).getDate() &&
                            yesterday.getMonth() === ( new Date(activity.starts_at)).getMonth() &&
                            yesterday.getFullYear() === ( new Date(activity.starts_at)).getFullYear()
                            ? 'to-sky-200 from-white'
                            :
                            ''}`}>
                            {editingActivity?.id === activity.id ? (
                                <ActivityForm activity={activity} goals={goals} onCancel={closeForm} />
                            ) : (
                            <>
                            <div className="flex items-baseline justify-between">
                                <h2 className="flex items-baseline gap-2 font-medium text-gray-900">
                                    {activity.title}
                                    {activity.goal_id && (
                                        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700">
                                            {goals.find((goal) => goal.id === activity.goal_id)?.name}
                                        </span>
                                    )}
                                </h2>
                                <div className="flex items-center gap-3">
                                    <span className="text-sm text-gray-500">
                                        {formatDateTime(activity.starts_at, timezone)} &ndash;{' '}
                                        {formatDateTime(activity.ends_at, timezone)}
                                    </span>
                                    {formatDuration(activity.starts_at, activity.ends_at) && (
                                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                                            {formatDuration(activity.starts_at, activity.ends_at)}
                                        </span>
                                    )}
                                    {activity.ends_at && new Date(activity.ends_at) > now && (
                                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                                            -{formatDuration(now, activity.ends_at)}
                                        </span>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => openEditForm(activity)}
                                        className="transparent"
                                    >
                                        Edit
                                    </button>
                                </div>
                            </div>
                            {activity.description && (
                                <div className="mt-1 whitespace-pre-line text-sm text-gray-600">{activity.description}</div>
                            )}
                            </>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </AppLayout>
    );
}
