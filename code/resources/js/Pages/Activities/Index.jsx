import { Link, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import AppLayout from '../../Layouts/AppLayout';
import HoursStats from '../../Components/HoursStats';
import { formatDateTime } from '../../Utils/toDatetimeLocalValue.js';
import ActivityForm from '../../Components/ActivityForm.jsx';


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
                                        <Link href={`/goals?goal_id=${activity.goal_id}`}
                                              title="Show this goal"
                                              className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700 hover:bg-indigo-200">
                                            {goals.find((goal) => goal.id === activity.goal_id)?.name}
                                        </Link>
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
