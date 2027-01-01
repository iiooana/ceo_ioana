import { useForm } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import { toDatetimeLocalValue } from '../Utils/toDatetimeLocalValue.js';
import { useUnsavedChangesWarning } from '../Utils/useUnsavedChangesWarning.js';

export default function ActivityForm({ activity, goals, onCancel, onSaved, submitOptions = {} }) {
    const { data, setData, post, put, processing, errors, reset, isDirty } = useForm({
        goal_id: activity?.goal_id ?? '',
        title: activity?.title ?? '',
        description: activity?.description ?? '',
        starts_at: toDatetimeLocalValue(activity ? new Date(activity.starts_at) : new Date()),
        ends_at: activity?.ends_at ? toDatetimeLocalValue(new Date(activity.ends_at)) : '',
    });
    const formRef = useRef(null);
    const selectableGoals = goals.filter(
        (goal) => goal.id === activity?.goal_id || (!goal.is_archived && !goal.completed_at),
    );

    useEffect(() => {
        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, []);

    useUnsavedChangesWarning(isDirty && !processing);

    function submit(e) {
        e.preventDefault();

        const options = {
            ...submitOptions,
            onSuccess: () => {
                reset();
                onSaved?.();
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
                    {selectableGoals.map((goal) => (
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
