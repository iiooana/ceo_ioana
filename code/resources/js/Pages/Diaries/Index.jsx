import { Link, useForm } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '../../Layouts/AppLayout';
import DiaryTabs from '../../Components/DiaryTabs.jsx';

function toDateValue(date) {
    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0'),
    ].join('-');
}

function formatDate(date) {
    return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
}

function DiaryForm({ selectableComponents, onCancel }) {
    const { data, setData, post, processing, errors } = useForm({
        date: toDateValue(new Date()),
        description: '',
        question_component_ids: [],
    });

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

export default function Index({ diaries, selectableComponents }) {
    const [showForm, setShowForm] = useState(false);

    return (
        <AppLayout>
            <div className="flex items-center justify-between">
                <h1>Diary</h1>

                {!showForm && (
                    <button type="button" onClick={() => setShowForm(true)}>Add Entry</button>
                )}
            </div>

            <DiaryTabs />

            {showForm && (
                <DiaryForm selectableComponents={selectableComponents} onCancel={() => setShowForm(false)} />
            )}

            {diaries.length === 0 ? (
                <p className="mt-4">No diary entries yet.</p>
            ) : (
                <ul className="mt-4 divide-y divide-gray-200 rounded-md border border-gray-200 bg-white">
                    {diaries.map((diary) => (
                        <li key={diary.id} className="p-4">
                            <div className="flex items-baseline justify-between">
                                <h2 className="flex items-baseline gap-2 font-medium text-gray-900">
                                    {formatDate(diary.date)}
                                    {diary.question_components_count > 0 && (
                                        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700">
                                            {diary.question_components_count} groups
                                        </span>
                                    )}
                                </h2>
                                <Link href={`/diaries/${diary.id}`} className="text-sm font-medium text-indigo-600 hover:text-indigo-500">
                                    Open
                                </Link>
                            </div>
                            {diary.description && (
                                <div className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-gray-600">
                                    {diary.description}
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </AppLayout>
    );
}
