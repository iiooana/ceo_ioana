import { Link, router, useForm } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import AppLayout from '../../Layouts/AppLayout';
import { useUnsavedChangesWarning } from '../../Utils/useUnsavedChangesWarning.js';

function formatDate(date) {
    return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
}

function ScoreInput({ value, maxScore, onChange }) {
    const scores = Array.from({ length: maxScore + 1 }, (unused, score) => score);

    return (
        <div className="mt-1 flex flex-wrap items-center gap-1">
            {scores.map((score) => (
                <button key={score} type="button"
                        onClick={() => onChange(value === score ? '' : score)}
                        className={`chip ${value === score ? 'chip-on' : ''}`}>
                    {score}
                </button>
            ))}
            {value !== '' && value !== null && (
                <button type="button" onClick={() => onChange('')} className="transparent ml-1">Clear</button>
            )}
        </div>
    );
}

export default function Show({ diary, selectableComponents, maxScore }) {
    const components = useMemo(() => {
        const byId = new Map();

        selectableComponents.forEach((component) => byId.set(component.id, { ...component, is_archived: false }));
        diary.groups.forEach((group) => byId.set(group.id, group));

        return byId;
    }, [diary, selectableComponents]);

    const { data, setData, put, transform, processing, errors, isDirty } = useForm({
        date: diary.date,
        description: diary.description ?? '',
        question_component_ids: diary.groups.map((group) => group.id),
        answers: Object.fromEntries(
            diary.groups.flatMap((group) => group.questions.map((question) => [
                question.id,
                { answer: question.answer ?? '', score: question.score ?? '' },
            ])),
        ),
    });

    const [confirmingDelete, setConfirmingDelete] = useState(false);

    useUnsavedChangesWarning(isDirty);

    transform(({ answers, ...rest }) => ({
        ...rest,
        responses: Object.entries(answers).map(([questionId, response]) => ({
            question_id: Number(questionId),
            answer: response.answer === '' ? null : response.answer,
            score: response.score === '' ? null : response.score,
        })),
    }));

    const selectedGroups = data.question_component_ids
        .map((id) => components.get(id))
        .filter(Boolean);

    function toggleComponent(id) {
        setData(
            'question_component_ids',
            data.question_component_ids.includes(id)
                ? data.question_component_ids.filter((selected) => selected !== id)
                : [...data.question_component_ids, id],
        );
    }

    function setAnswer(questionId, field, value) {
        setData('answers', {
            ...data.answers,
            [questionId]: { ...(data.answers[questionId] ?? { answer: '', score: '' }), [field]: value },
        });
    }

    function submit(event) {
        event.preventDefault();

        put(`/diaries/${diary.id}`, { preserveScroll: true });
    }

    function destroy() {
        router.delete(`/diaries/${diary.id}`);
    }

    return (
        <AppLayout>
            <div className="flex items-center justify-between">
                <h1>{formatDate(data.date)}</h1>

                <div className="flex items-center gap-3">
                    <Link href="/diaries" className="text-sm font-medium text-indigo-600 hover:text-indigo-500">
                        Back
                    </Link>
                    {confirmingDelete ? (
                        <>
                            <button type="button" onClick={() => setConfirmingDelete(false)} className="cancel">
                                Cancel
                            </button>
                            <button type="button" onClick={destroy} className="action archive">
                                Confirm delete
                            </button>
                        </>
                    ) : (
                        <button type="button" onClick={() => setConfirmingDelete(true)} className="action edit">
                            Delete
                        </button>
                    )}
                </div>
            </div>

            <form onSubmit={submit}>
                <div className="my-4 rounded-md border border-gray-200 bg-white p-4">
                    <div>
                        <label htmlFor="date" className="block">Date</label>
                        <input id="date" type="date"
                               value={data.date}
                               onChange={(event) => setData('date', event.target.value)}
                               className="mt-1" />
                        {errors.date && <p className="mt-1 error">{errors.date}</p>}
                    </div>

                    <div className="mt-4">
                        <label htmlFor="description" className="block">Description</label>
                        <textarea id="description" rows="6"
                                  value={data.description}
                                  onChange={(event) => setData('description', event.target.value)}
                                  className="mt-1 block w-full rounded-md border border-gray-300 p-2 shadow-sm sm:text-sm" />
                        {errors.description && <p className="mt-1 error">{errors.description}</p>}
                    </div>

                    <div className="mt-4">
                        <span className="text-sm font-medium text-gray-700">Question groups</span>
                        <div className="mt-2 flex flex-wrap gap-2">
                            {[...components.values()].map((component) => (
                                <button key={component.id} type="button"
                                        onClick={() => toggleComponent(component.id)}
                                        className={`chip ${data.question_component_ids.includes(component.id) ? 'chip-on' : ''}`}>
                                    {component.name}
                                    {component.is_archived && ' (archived)'}
                                </button>
                            ))}
                        </div>
                        <p className="mt-2">Removing a group deletes the answers it collected for this entry.</p>
                    </div>
                </div>

                {selectedGroups.map((group) => (
                    <div key={group.id} className="my-4 rounded-md border border-gray-200 bg-white p-4">
                        <h2 className="flex items-baseline gap-2 font-medium text-gray-900">
                            {group.name}
                            {group.is_archived && (
                                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                                    archived
                                </span>
                            )}
                        </h2>

                        {group.questions.length === 0 ? (
                            <p className="mt-2">This group has no questions.</p>
                        ) : (
                            <ul className="mt-3 divide-y divide-gray-100">
                                {group.questions.map((question) => (
                                    <li key={question.id} className="py-3">
                                        <label htmlFor={`question-${question.id}`} className="block whitespace-pre-line">
                                            {question.question}
                                        </label>

                                        {question.type === 'score' ? (
                                            <ScoreInput
                                                value={data.answers[question.id]?.score ?? ''}
                                                maxScore={maxScore}
                                                onChange={(score) => setAnswer(question.id, 'score', score)} />
                                        ) : (
                                            <textarea id={`question-${question.id}`} rows="3"
                                                      value={data.answers[question.id]?.answer ?? ''}
                                                      onChange={(event) => setAnswer(question.id, 'answer', event.target.value)}
                                                      className="mt-1 block w-full rounded-md border border-gray-300 p-2 shadow-sm sm:text-sm" />
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                ))}

                <div className="flex justify-end">
                    <button type="submit" disabled={processing || !isDirty}>Save</button>
                </div>
            </form>
        </AppLayout>
    );
}
