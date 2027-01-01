import { Link, router, useForm } from '@inertiajs/react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import AppLayout from '../../Layouts/AppLayout';
import { useUnsavedChangesWarning } from '../../Utils/useUnsavedChangesWarning.js';

function formatDate(date) {
    return new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
}

function summarise(text, length = 80) {
    const [firstLine] = text.split('\n');

    return firstLine.length > length ? `${firstLine.slice(0, length)}…` : firstLine;
}

function GrowingTextarea({ value, className = '', ...props }) {
    const textarea = useRef(null);

    function resize() {
        const element = textarea.current;

        if (!element) {
            return;
        }

        element.style.height = 'auto';
        element.style.height = `${element.scrollHeight}px`;
    }

    useLayoutEffect(resize, [value]);

    useEffect(() => {
        window.addEventListener('resize', resize);

        return () => window.removeEventListener('resize', resize);
    }, []);

    return (
        <textarea ref={textarea} value={value}
                  className={`${className} resize-none overflow-hidden transition-none`}
                  {...props} />
    );
}

function ScoreInput({ value, maxScore, onChange }) {
    const scores = Array.from({ length: maxScore + 1 }, (unused, score) => score);

    return (
        <div className="mt-2 flex flex-wrap items-center gap-1">
            {scores.map((score) => (
                <button key={score} type="button"
                        onClick={() => onChange(value === score ? '' : score)}
                        className={`paper-chip ${value === score ? 'paper-chip-on' : ''}`}>
                    {score}
                </button>
            ))}
            {value !== '' && value !== null && (
                <button type="button" onClick={() => onChange('')} className="transparent ml-1 text-stone-500 hover:text-stone-700">
                    Clear
                </button>
            )}
        </div>
    );
}

function QuestionField({ question, response, maxScore, onChange }) {
    return (
        <>
            <label htmlFor={`question-${question.id}`}
                   className="block whitespace-pre-line font-serif text-base font-medium text-stone-700">
                {question.question}
            </label>

            {question.type === 'score' ? (
                <ScoreInput value={response?.score ?? ''} maxScore={maxScore}
                            onChange={(score) => onChange('score', score)} />
            ) : (
                <GrowingTextarea id={`question-${question.id}`} rows="3"
                                 value={response?.answer ?? ''}
                                 placeholder="…"
                                 onChange={(event) => onChange('answer', event.target.value)}
                                 className="paper-field ruled mt-2" />
            )}
        </>
    );
}

export default function Show({ diary, selectableComponents, maxScore }) {
    const [randomQuestion, setRandomQuestion] = useState(null);
    const [randomGroup, setRandomGroup] = useState(null);
    const [confirmingDelete, setConfirmingDelete] = useState(false);

    const components = useMemo(() => {
        const byId = new Map();

        selectableComponents.forEach((component) => byId.set(component.id, { ...component, is_archived: false }));
        diary.groups.forEach((group) => byId.set(group.id, group));

        return byId;
    }, [diary, selectableComponents]);

    const questionsById = useMemo(() => {
        const byId = new Map();

        selectableComponents.forEach((component) => component.questions.forEach((question) => byId.set(question.id, {
            ...question,
            component_id: component.id,
            group: component.name,
        })));
        diary.extra_questions.forEach((question) => byId.set(question.id, question));

        return byId;
    }, [diary, selectableComponents]);

    const { data, setData, put, transform, processing, errors, isDirty } = useForm({
        date: diary.date,
        description: diary.description ?? '',
        question_component_ids: diary.groups.map((group) => group.id),
        question_ids: diary.extra_questions.map((question) => question.id),
        answers: Object.fromEntries([
            ...diary.groups.flatMap((group) => group.questions.map((question) => [
                question.id,
                { answer: question.answer ?? '', score: question.score ?? '' },
            ])),
            ...diary.extra_questions.map((question) => [
                question.id,
                { answer: question.answer ?? '', score: question.score ?? '' },
            ]),
        ]),
    });

    useUnsavedChangesWarning(isDirty && !processing);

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

    const groupedQuestionIds = new Set(selectedGroups.flatMap((group) => group.questions.map((question) => question.id)));

    const extraQuestions = data.question_ids
        .map((id) => questionsById.get(id))
        .filter((question) => question && !groupedQuestionIds.has(question.id));

    const headerGroupNames = [...new Set([
        ...selectedGroups.map((group) => group.name),
        ...extraQuestions.map((question) => question.group).filter(Boolean),
    ])];

    const availableQuestions = [...questionsById.values()].filter((question) => (
        !groupedQuestionIds.has(question.id) && !data.question_ids.includes(question.id)
    ));

    const availableGroups = selectableComponents.filter((component) => (
        !data.question_component_ids.includes(component.id)
    ));

    function addGroup(id) {
        setRandomGroup(null);

        if (!data.question_component_ids.includes(id)) {
            setData('question_component_ids', [...data.question_component_ids, id]);
        }
    }

    function removeGroup(id) {
        setData('question_component_ids', data.question_component_ids.filter((groupId) => groupId !== id));
    }

    function pickRandomGroup() {
        const others = availableGroups.filter((group) => group.id !== randomGroup?.id);
        const pool = others.length > 0 ? others : availableGroups;

        setRandomGroup(pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : null);
    }

    function addQuestion(id) {
        setRandomQuestion(null);

        if (!data.question_ids.includes(id)) {
            setData('question_ids', [...data.question_ids, id]);
        }
    }

    function removeQuestion(id) {
        setData('question_ids', data.question_ids.filter((questionId) => questionId !== id));
    }

    function pickRandomQuestion() {
        const others = availableQuestions.filter((question) => question.id !== randomQuestion?.id);
        const pool = others.length > 0 ? others : availableQuestions;

        setRandomQuestion(pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : null);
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

    return (
        <AppLayout>
            <div className="flex items-center justify-between gap-4">
                <h1 className="font-serif first-letter:uppercase">{formatDate(data.date)}</h1>

                <Link href="/diaries" className="text-sm font-medium text-indigo-600 hover:text-indigo-500">
                    Back
                </Link>
            </div>

            <form onSubmit={submit}>
                {errors.date && <p className="mt-4 error">{errors.date}</p>}

                <div className="paper my-4 px-6 py-6 sm:px-10 sm:py-8">
                    <div className="flex items-baseline justify-between gap-3 border-b border-dashed border-amber-700/25 pb-3">
                        <h2 className="font-serif text-lg text-stone-700 first-letter:uppercase">{formatDate(data.date)}</h2>
                        <span className="font-serif text-sm text-stone-400">
                            {headerGroupNames.join(' · ')}
                        </span>
                    </div>

                    <div className="mt-5">
                        <label htmlFor="description" className="font-serif text-sm font-medium tracking-wide text-stone-500 uppercase">
                            Today
                        </label>
                        <GrowingTextarea id="description" rows="6"
                                         value={data.description}
                                         placeholder="How did it go?"
                                         onChange={(event) => setData('description', event.target.value)}
                                         className="paper-field ruled mt-2" />
                        {errors.description && <p className="mt-1 error">{errors.description}</p>}
                    </div>

                    {selectedGroups.map((group) => (
                        <div key={group.id} className="mt-8 border-t border-dashed border-amber-700/25 pt-5">
                            <div className="flex items-baseline justify-between gap-3">
                                <h3 className="flex items-baseline gap-2 font-serif text-sm font-semibold tracking-wide text-stone-500 uppercase">
                                    {group.name}
                                    {group.is_archived && (
                                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 normal-case">
                                            archived
                                        </span>
                                    )}
                                </h3>
                                <button type="button" className="paper-chip shrink-0" onClick={() => removeGroup(group.id)}>
                                    Remove
                                </button>
                            </div>

                            {group.questions.length === 0 ? (
                                <p className="mt-2 text-stone-400">This group has no questions.</p>
                            ) : (
                                <ul className="mt-3 space-y-6">
                                    {group.questions.map((question) => (
                                        <li key={question.id}>
                                            <QuestionField question={question}
                                                           response={data.answers[question.id]}
                                                           maxScore={maxScore}
                                                           onChange={(field, value) => setAnswer(question.id, field, value)} />
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    ))}

                    <div className="mt-8 border-t border-dashed border-amber-700/25 pt-5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="font-serif text-sm font-semibold tracking-wide text-stone-500 uppercase">
                                Question groups
                            </h3>
                            <span className="font-serif text-xs text-stone-400">
                                {selectedGroups.length > 0 && `${selectedGroups.length} added · `}
                                {availableGroups.length} to pick from
                            </span>
                        </div>

                        {randomGroup ? (
                            <div className="mt-4 rounded-md border border-amber-300/70 bg-white/60 p-4">
                                <div className="flex items-start justify-between gap-3">
                                    <span className="font-serif text-xs font-semibold tracking-wide text-stone-500 uppercase">
                                        Random group
                                    </span>
                                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-stone-600">
                                        {randomGroup.questions.length} questions
                                    </span>
                                </div>

                                <p className="mt-2 font-serif text-base text-stone-800">{randomGroup.name}</p>

                                {randomGroup.questions.length > 0 && (
                                    <ul className="mt-2 space-y-1">
                                        {randomGroup.questions.map((question) => (
                                            <li key={question.id} className="font-serif text-sm text-stone-500">
                                                {summarise(question.question, 120)}
                                            </li>
                                        ))}
                                    </ul>
                                )}

                                <div className="mt-4 flex flex-wrap items-center gap-2">
                                    <button type="button" onClick={() => addGroup(randomGroup.id)}>Answer this group</button>
                                    <button type="button" className="cancel" onClick={pickRandomGroup}>Another one</button>
                                    <button type="button" className="transparent ml-auto text-stone-500 hover:text-stone-700"
                                            onClick={() => setRandomGroup(null)}>
                                        Dismiss
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="mt-4 flex flex-wrap items-center gap-3">
                                <button type="button" className="paper-chip px-4 py-2 text-sm"
                                        disabled={availableGroups.length === 0}
                                        onClick={pickRandomGroup}>
                                    Pick a random group
                                </button>

                                <select value=""
                                        disabled={availableGroups.length === 0}
                                        onChange={(event) => event.target.value && addGroup(Number(event.target.value))}
                                        className="rounded-md border border-amber-300/70 bg-white/60 p-2 text-sm text-stone-700 disabled:opacity-50">
                                    <option value="">Or add a specific group…</option>
                                    {availableGroups.map((component) => (
                                        <option key={component.id} value={component.id}>
                                            {component.name} ({component.questions.length})
                                        </option>
                                    ))}
                                </select>

                                {availableGroups.length === 0 && (
                                    <p className="text-stone-400">Every group is already on this entry.</p>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="mt-8 border-t border-dashed border-amber-700/25 pt-5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="font-serif text-sm font-semibold tracking-wide text-stone-500 uppercase">
                                Single questions
                            </h3>
                            <span className="font-serif text-xs text-stone-400">
                                {extraQuestions.length > 0 && `${extraQuestions.length} added · `}
                                {availableQuestions.length} to pick from
                            </span>
                        </div>

                        {extraQuestions.length > 0 && (
                            <ul className="mt-3 space-y-6">
                                {extraQuestions.map((question) => (
                                    <li key={question.id}>
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0 flex-1">
                                                <QuestionField question={question}
                                                               response={data.answers[question.id]}
                                                               maxScore={maxScore}
                                                               onChange={(field, value) => setAnswer(question.id, field, value)} />
                                            </div>
                                            <div className="flex shrink-0 items-center gap-2">
                                                {question.group && (
                                                    <span className="rounded-full bg-amber-100/70 px-2 py-0.5 text-xs font-medium text-stone-600">
                                                        {question.group}
                                                    </span>
                                                )}
                                                <button type="button" className="paper-chip" onClick={() => removeQuestion(question.id)}>
                                                    Remove
                                                </button>
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}

                        {randomQuestion ? (
                            <div className="mt-4 rounded-md border border-amber-300/70 bg-white/60 p-4">
                                <div className="flex items-start justify-between gap-3">
                                    <span className="font-serif text-xs font-semibold tracking-wide text-stone-500 uppercase">
                                        Random question
                                    </span>
                                    {randomQuestion.group && (
                                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-stone-600">
                                            {randomQuestion.group}
                                        </span>
                                    )}
                                </div>

                                <p className="mt-2 whitespace-pre-line font-serif text-base text-stone-800">
                                    {randomQuestion.question}
                                </p>

                                <div className="mt-4 flex flex-wrap items-center gap-2">
                                    <button type="button" onClick={() => addQuestion(randomQuestion.id)}>Answer this</button>
                                    <button type="button" className="cancel" onClick={pickRandomQuestion}>Another one</button>
                                    <button type="button" className="transparent ml-auto text-stone-500 hover:text-stone-700"
                                            onClick={() => setRandomQuestion(null)}>
                                        Dismiss
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="mt-4 flex flex-wrap items-center gap-3">
                                <button type="button" className="paper-chip px-4 py-2 text-sm"
                                        disabled={availableQuestions.length === 0}
                                        onClick={pickRandomQuestion}>
                                    Pick a random question
                                </button>

                                <select value=""
                                        disabled={availableQuestions.length === 0}
                                        onChange={(event) => event.target.value && addQuestion(Number(event.target.value))}
                                        className="rounded-md border border-amber-300/70 bg-white/60 p-2 text-sm text-stone-700 disabled:opacity-50">
                                    <option value="">Or add a specific question…</option>
                                    {selectableComponents.map((component) => {
                                        const options = component.questions.filter((question) => (
                                            availableQuestions.some((available) => available.id === question.id)
                                        ));

                                        return options.length === 0 ? null : (
                                            <optgroup key={component.id} label={component.name}>
                                                {options.map((question) => (
                                                    <option key={question.id} value={question.id}>
                                                        {summarise(question.question)}
                                                    </option>
                                                ))}
                                            </optgroup>
                                        );
                                    })}
                                </select>

                                {availableQuestions.length === 0 && (
                                    <p className="text-stone-400">Every question is already on this entry.</p>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                <div className="pointer-events-none sticky bottom-4 z-20 flex justify-end">
                    <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-amber-300/70 bg-white/90 py-2 pr-2 pl-4 shadow-lg backdrop-blur">
                        {isDirty && <p className="text-amber-700">Unsaved changes</p>}
                        <button type="submit" disabled={processing || !isDirty}>Save</button>
                    </div>
                </div>
            </form>

            <div className="mt-10 flex items-center justify-end gap-3 border-t border-dashed border-amber-700/25 pt-5">
                {confirmingDelete ? (
                    <>
                        <p className="mr-auto text-stone-500">Delete this entry for good?</p>
                        <button type="button" className="cancel" onClick={() => setConfirmingDelete(false)}>
                            Cancel
                        </button>
                        <button type="button" className="action archive"
                                onClick={() => router.delete(`/diaries/${diary.id}`)}>
                            Confirm delete
                        </button>
                    </>
                ) : (
                    <button type="button" className="action edit" onClick={() => setConfirmingDelete(true)}>
                        Delete
                    </button>
                )}
            </div>
        </AppLayout>
    );
}
