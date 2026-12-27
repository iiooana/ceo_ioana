import { router, useForm } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import AppLayout from '../../Layouts/AppLayout';
import DiaryTabs from '../../Components/DiaryTabs.jsx';
import { useUnsavedChangesWarning } from '../../Utils/useUnsavedChangesWarning.js';

const TYPE_LABELS = {
    text: 'Text',
    score: 'Score 0-10',
};

const TYPE_BADGES = {
    text: 'bg-slate-100 text-slate-600',
    score: 'bg-indigo-50 text-indigo-700',
};

const VISIBLE_QUESTIONS = 3;

const FILTERS = [
    { value: 'active', label: 'Active' },
    { value: 'archived', label: 'Archived' },
    { value: 'all', label: 'All' },
];

const SORTS = [
    { value: 'order', label: 'Their order' },
    { value: 'created', label: 'Newest first' },
    { value: 'updated', label: 'Recently updated' },
];

function questionsForFilter(component, questions, filter) {
    if (filter === 'all' || (filter === 'archived' && component.is_archived)) {
        return questions;
    }

    return questions.filter((question) => question.is_archived === (filter === 'archived'));
}

function matchesFilter(component, filter) {
    if (filter === 'all') {
        return true;
    }

    if (filter === 'archived') {
        return component.is_archived || component.questions.some((question) => question.is_archived);
    }

    return !component.is_archived;
}

function normalise(value) {
    return value.toLowerCase().trim();
}

function matchesSearch(component, search) {
    return search === ''
        || normalise(component.name).includes(search)
        || component.questions.some((question) => normalise(question.question).includes(search));
}

function questionsForSearch(component, questions, search) {
    if (search === '' || normalise(component.name).includes(search)) {
        return questions;
    }

    return questions.filter((question) => normalise(question.question).includes(search));
}

function sortComponents(components, sort) {
    if (sort === 'order') {
        return components;
    }

    const field = sort === 'created' ? 'created_at' : 'updated_at';

    return [...components].sort((a, b) => (
        new Date(b[field] ?? 0) - new Date(a[field] ?? 0) || b.id - a.id
    ));
}

function ComponentForm({ component, onCancel }) {
    const { data, setData, post, put, processing, errors, reset, isDirty } = useForm({
        name: component?.name ?? '',
        is_archived: component?.is_archived ?? false,
        order: component?.order ?? '',
    });

    useUnsavedChangesWarning(isDirty && !processing);

    function submit(event) {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                onCancel();
            },
        };

        if (component) {
            put(`/question-components/${component.id}`, options);
        } else {
            post('/question-components', options);
        }
    }

    const fieldId = `component-name-${component?.id ?? 'new'}`;

    return (
        <form onSubmit={submit}>
            <div className="grid grid-cols-2 gap-6">
                <div>
                    <label htmlFor={fieldId} className="block">Name</label>
                    <input id={fieldId} type="text" autoFocus
                           value={data.name}
                           onChange={(event) => setData('name', event.target.value)}
                           className="mt-1" />
                    {errors.name && <p className="mt-1 error">{errors.name}</p>}
                </div>

                <label htmlFor={`${fieldId}-archived`} className="flex items-end gap-2 pb-2">
                    <input id={`${fieldId}-archived`} type="checkbox"
                           checked={data.is_archived}
                           onChange={(event) => setData('is_archived', event.target.checked)} />
                    Archived
                </label>
            </div>

            <div className="mt-4 flex justify-end gap-2">
                <button type="button" onClick={onCancel} className="cancel">Cancel</button>
                <button type="submit" disabled={processing}>Save</button>
            </div>
        </form>
    );
}

function QuestionForm({ componentId, question, types, onCancel }) {
    const { data, setData, post, put, processing, errors, reset, isDirty } = useForm({
        question_component_id: componentId,
        question: question?.question ?? '',
        type: question?.type ?? types[0],
        is_archived: question?.is_archived ?? false,
        order: question?.order ?? '',
    });

    useUnsavedChangesWarning(isDirty && !processing);

    function submit(event) {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                onCancel();
            },
        };

        if (question) {
            put(`/questions/${question.id}`, options);
        } else {
            post('/questions', options);
        }
    }

    return (
        <form onSubmit={submit} className="my-2 rounded-md border border-gray-200 bg-gray-50 p-3">
            <div>
                <label htmlFor={`question-text-${question?.id ?? 'new'}`} className="block">Question</label>
                <textarea id={`question-text-${question?.id ?? 'new'}`} rows="10"
                          value={data.question}
                          onChange={(event) => setData('question', event.target.value)}
                          className="mt-1 block w-full rounded-md border border-gray-300 p-2 shadow-sm sm:text-sm" />
                {errors.question && <p className="mt-1 error">{errors.question}</p>}
            </div>

            <div className="mt-3 flex items-end gap-6">
                <div>
                    <label htmlFor={`question-type-${question?.id ?? 'new'}`} className="block">Response type</label>
                    <select id={`question-type-${question?.id ?? 'new'}`}
                            value={data.type}
                            onChange={(event) => setData('type', event.target.value)}
                            className="mt-1 rounded-md border border-gray-300 p-2 shadow-sm sm:text-sm">
                        {types.map((type) => (
                            <option key={type} value={type}>{TYPE_LABELS[type] ?? type}</option>
                        ))}
                    </select>
                    {errors.type && <p className="mt-1 error">{errors.type}</p>}
                </div>

                <label className="flex items-end gap-2 pb-2">
                    <input type="checkbox"
                           checked={data.is_archived}
                           onChange={(event) => setData('is_archived', event.target.checked)} />
                    Archived
                </label>

                <div className="ml-auto flex gap-2">
                    <button type="button" onClick={onCancel} className="cancel">Cancel</button>
                    <button type="submit" disabled={processing}>Save</button>
                </div>
            </div>
        </form>
    );
}

function SortableQuestion({ question, position, onEdit, onToggleArchive }) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: question.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : 1,
    };

    const [title, ...rest] = question.question.split('\n');
    const detail = rest.join('\n').trim();

    return (
        <li ref={setNodeRef} style={style}
            className={`group flex items-start justify-between gap-3 rounded-md px-2 py-2.5 hover:bg-gray-50 ${isDragging ? 'bg-white shadow-md ring-1 ring-gray-200' : ''}`}>
            <div className="flex min-w-0 items-start gap-2">
                <button type="button" {...attributes} {...listeners}
                        className="transparent cursor-grab touch-none px-1 text-gray-300 opacity-0 group-hover:opacity-100 active:cursor-grabbing"
                        aria-label={`Reorder question ${position}`}>
                    ⠿
                </button>
                <span className="w-5 shrink-0 pt-0.5 text-right text-xs font-medium text-gray-400 tabular-nums">
                    {position}
                </span>
                <div className="min-w-0">
                    <p className={`text-sm font-medium whitespace-pre-line ${question.is_archived ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
                        {title}
                    </p>
                    {detail && (
                        <p className={`mt-0.5 whitespace-pre-line ${question.is_archived ? 'text-gray-300' : 'text-gray-500'}`}>
                            {detail}
                        </p>
                    )}
                </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${TYPE_BADGES[question.type] ?? 'bg-gray-100 text-gray-600'}`}>
                    {TYPE_LABELS[question.type] ?? question.type}
                </span>
                <div className="flex items-center gap-2 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                    <button type="button" className="action archive" onClick={() => onToggleArchive(question)}>
                        {question.is_archived ? 'Unarchive' : 'Archive'}
                    </button>
                    <button type="button" className="action edit" onClick={() => onEdit(question)}>Edit</button>
                </div>
            </div>
        </li>
    );
}

function SortableComponent({ component, position, types, filter, search, draggable, isEditing, onEdit, onCancelEdit, onToggleArchive }) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: component.id,
        disabled: !draggable,
    });
    const [addingQuestion, setAddingQuestion] = useState(false);
    const [editingQuestion, setEditingQuestion] = useState(null);
    const [expanded, setExpanded] = useState(false);
    const [orderedQuestions, setOrderedQuestions] = useState(component.questions);

    useEffect(() => setOrderedQuestions(component.questions), [component.questions]);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : 1,
    };

    function handleDragEnd({ active, over }) {
        if (!over || active.id === over.id) {
            return;
        }

        const oldIndex = orderedQuestions.findIndex((question) => question.id === active.id);
        const newIndex = orderedQuestions.findIndex((question) => question.id === over.id);
        const reordered = arrayMove(orderedQuestions, oldIndex, newIndex);

        setOrderedQuestions(reordered);

        router.put('/questions/reorder', { ids: reordered.map((question) => question.id) }, {
            preserveScroll: true,
            preserveState: true,
            onError: () => setOrderedQuestions(component.questions),
        });
    }

    function toggleQuestionArchive(question) {
        router.put(`/questions/${question.id}`, {
            question_component_id: component.id,
            question: question.question,
            type: question.type,
            is_archived: !question.is_archived,
            order: question.order,
        }, { preserveScroll: true, preserveState: true });
    }

    const filteredQuestions = questionsForSearch(component, questionsForFilter(component, orderedQuestions, filter), search);
    const visibleQuestions = expanded || search !== '' ? filteredQuestions : filteredQuestions.slice(0, VISIBLE_QUESTIONS);
    const hiddenCount = filteredQuestions.length - visibleQuestions.length;
    const archivedQuestions = orderedQuestions.filter((question) => question.is_archived).length;

    return (
        <li ref={setNodeRef} style={style}
            className={`overflow-hidden rounded-lg border bg-white shadow-sm ${isEditing ? 'border-indigo-300' : 'border-gray-200'} ${isDragging ? 'shadow-lg' : ''}`}>
            {isEditing ? (
                <div className="border-b border-gray-100 bg-indigo-50/40 px-4 py-3">
                    <ComponentForm component={component} onCancel={onCancelEdit} />
                </div>
            ) : (
                <div className={`group flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 ${component.is_archived ? 'bg-gray-50' : 'bg-white'}`}>
                    <h2 className="flex min-w-0 items-center gap-2 font-medium text-gray-900">
                        {draggable && (
                            <button type="button" {...attributes} {...listeners}
                                    className="transparent cursor-grab touch-none px-1 text-gray-300 group-hover:text-gray-400 active:cursor-grabbing"
                                    aria-label={`Reorder ${component.name}`}>
                                ⠿
                            </button>
                        )}
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-gray-100 text-xs font-semibold text-gray-500 tabular-nums">
                            {position}
                        </span>
                        <span className={`truncate ${component.is_archived ? 'text-gray-400' : ''}`}>
                            {component.name}
                        </span>
                        <span className="shrink-0 text-xs font-normal text-gray-400">
                            {orderedQuestions.length} {orderedQuestions.length === 1 ? 'question' : 'questions'}
                        </span>
                        {archivedQuestions > 0 && (
                            <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                                {archivedQuestions} archived
                            </span>
                        )}
                        {component.is_archived && (
                            <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                                archived
                            </span>
                        )}
                        {component.diaries_count > 0 && (
                            <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                                used in {component.diaries_count}
                            </span>
                        )}
                    </h2>

                    <div className="flex shrink-0 items-center gap-2 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                        <button type="button" className="action archive" onClick={() => onToggleArchive(component)}>
                            {component.is_archived ? 'Unarchive' : 'Archive'}
                        </button>
                        <button type="button" className="action edit" onClick={() => onEdit(component)}>Edit</button>
                    </div>
                </div>
            )}

            <div className="px-2 py-1">
                {filteredQuestions.length === 0 ? (
                    <p className="px-2 py-3">
                        {orderedQuestions.length === 0 ? 'No questions yet.' : 'No questions match this filter.'}
                    </p>
                ) : (
                    <DndContext sensors={sensors} collisionDetection={closestCenter}
                                modifiers={[restrictToVerticalAxis, restrictToParentElement]}
                                onDragEnd={handleDragEnd}>
                        <SortableContext items={visibleQuestions.map((question) => question.id)} strategy={verticalListSortingStrategy}>
                            <ul className="divide-y divide-gray-50">
                                {visibleQuestions.map((question) => (
                                    editingQuestion?.id === question.id ? (
                                        <li key={question.id} className="py-2">
                                            <QuestionForm componentId={component.id} question={question} types={types}
                                                          onCancel={() => setEditingQuestion(null)} />
                                        </li>
                                    ) : (
                                        <SortableQuestion key={question.id} question={question}
                                                          position={orderedQuestions.indexOf(question) + 1}
                                                          onEdit={setEditingQuestion}
                                                          onToggleArchive={toggleQuestionArchive} />
                                    )
                                ))}
                            </ul>
                        </SortableContext>
                    </DndContext>
                )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/60 px-4 py-2">
                {addingQuestion ? (
                    <div className="w-full">
                        <QuestionForm componentId={component.id} types={types} onCancel={() => setAddingQuestion(false)} />
                    </div>
                ) : (
                    <>
                        <button type="button" className="transparent" onClick={() => setAddingQuestion(true)}>
                            + Add question
                        </button>

                        {search === '' && filteredQuestions.length > VISIBLE_QUESTIONS && (
                            <button type="button" className="transparent text-gray-500 hover:text-gray-700"
                                    onClick={() => setExpanded(!expanded)}>
                                {expanded
                                    ? 'Show less'
                                    : `Show ${hiddenCount} more ${hiddenCount === 1 ? 'question' : 'questions'}`}
                            </button>
                        )}
                    </>
                )}
            </div>
        </li>
    );
}

export default function Index({ components, types }) {
    const [showForm, setShowForm] = useState(false);
    const [editingComponent, setEditingComponent] = useState(null);
    const [filter, setFilter] = useState('active');
    const [sort, setSort] = useState('order');
    const [searchTerm, setSearchTerm] = useState('');
    const [orderedComponents, setOrderedComponents] = useState(components);

    useEffect(() => setOrderedComponents(components), [components]);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );

    function handleDragEnd({ active, over }) {
        if (!over || active.id === over.id) {
            return;
        }

        const oldIndex = orderedComponents.findIndex((component) => component.id === active.id);
        const newIndex = orderedComponents.findIndex((component) => component.id === over.id);
        const reordered = arrayMove(orderedComponents, oldIndex, newIndex);

        setOrderedComponents(reordered);

        router.put('/question-components/reorder', { ids: reordered.map((component) => component.id) }, {
            preserveScroll: true,
            preserveState: true,
            onError: () => setOrderedComponents(components),
        });
    }

    function toggleArchive(component) {
        router.put(`/question-components/${component.id}`, {
            name: component.name,
            is_archived: !component.is_archived,
            order: component.order,
        }, { preserveScroll: true, preserveState: true });
    }

    const search = normalise(searchTerm);

    const visibleComponents = sortComponents(
        orderedComponents.filter((component) => matchesFilter(component, filter) && matchesSearch(component, search)),
        sort,
    );

    const counts = {
        active: orderedComponents.filter((component) => !component.is_archived).length,
        archived: orderedComponents.filter((component) => component.is_archived).length,
        all: orderedComponents.length,
    };

    const archivedQuestions = orderedComponents.reduce(
        (total, component) => total + component.questions.filter((question) => question.is_archived).length,
        0,
    );

    function openCreateForm() {
        setEditingComponent(null);
        setShowForm(true);
    }

    function openEditForm(component) {
        setShowForm(false);
        setEditingComponent(component);
    }

    function closeForm() {
        setEditingComponent(null);
        setShowForm(false);
    }

    return (
        <AppLayout>
            <div className="flex items-center justify-between">
                <h1>Diary</h1>

                {!showForm && (
                    <button type="button" onClick={openCreateForm}>Add Group</button>
                )}
            </div>

            <DiaryTabs counts={{ '/diaries/questions': orderedComponents.length }} />

            <p className="mt-4 rounded-md bg-gray-100/70 px-3 py-2 text-gray-500">
                Archived groups stay out of new diary entries but keep showing on the entries that already use them.
            </p>

            {showForm && (
                <div className="my-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                    <ComponentForm onCancel={closeForm} />
                </div>
            )}

            {orderedComponents.length > 0 && (
                <div className="mt-4 space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="relative min-w-60 flex-1">
                            <input type="search" value={searchTerm}
                                   placeholder="Search groups and questions…"
                                   onChange={(event) => setSearchTerm(event.target.value)}
                                   className="w-full rounded-md border border-gray-300 p-2 pr-16 shadow-sm sm:text-sm" />
                            {search !== '' && (
                                <button type="button"
                                        className="transparent absolute inset-y-0 right-2 text-gray-500 hover:text-gray-700"
                                        onClick={() => setSearchTerm('')}>
                                    Clear
                                </button>
                            )}
                        </div>

                        <label className="flex items-center gap-2 text-xs font-medium tracking-wide text-gray-500 uppercase">
                            Sort
                            <select value={sort}
                                    onChange={(event) => setSort(event.target.value)}
                                    className="rounded-md border border-gray-300 p-2 text-sm font-normal normal-case text-gray-700 shadow-sm">
                                {SORTS.map((option) => (
                                    <option key={option.value} value={option.value}>{option.label}</option>
                                ))}
                            </select>
                        </label>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-medium uppercase tracking-wide text-gray-500">Show</span>
                            {FILTERS.map((option) => (
                                <button key={option.value} type="button"
                                        className={`chip ${filter === option.value ? 'chip-on' : ''}`}
                                        onClick={() => setFilter(option.value)}>
                                    {option.label}
                                    <span className="ml-1 opacity-70 tabular-nums">{counts[option.value]}</span>
                                </button>
                            ))}
                            {search !== '' && (
                                <span className="text-gray-500">
                                    {visibleComponents.length} {visibleComponents.length === 1 ? 'match' : 'matches'}
                                </span>
                            )}
                        </div>

                        <p className={archivedQuestions > 0 ? 'text-amber-700' : ''}>
                            {archivedQuestions === 0
                                ? 'No archived questions'
                                : `${archivedQuestions} archived ${archivedQuestions === 1 ? 'question' : 'questions'}`}
                        </p>
                    </div>
                </div>
            )}

            {visibleComponents.length === 0 ? (
                <div className="mt-6 rounded-lg border border-dashed border-gray-300 bg-white p-10 text-center">
                    <p className="font-medium text-gray-900">
                        {orderedComponents.length === 0
                            ? 'No question groups yet'
                            : search !== '' ? `Nothing matches “${searchTerm.trim()}”` : 'Nothing archived here'}
                    </p>
                    <p className="mt-1">
                        {orderedComponents.length === 0
                            ? 'Groups bundle the questions you answer in a diary entry.'
                            : 'No group or question matches this filter.'}
                    </p>
                    {search !== '' && (
                        <button type="button" className="mt-4 cancel" onClick={() => setSearchTerm('')}>
                            Clear search
                        </button>
                    )}
                    {orderedComponents.length === 0 && (
                        <button type="button" className="mt-4" onClick={openCreateForm}>Add Group</button>
                    )}
                </div>
            ) : (
                <DndContext sensors={sensors} collisionDetection={closestCenter}
                            modifiers={[restrictToVerticalAxis, restrictToParentElement]}
                            onDragEnd={handleDragEnd}>
                    <SortableContext items={visibleComponents.map((component) => component.id)} strategy={verticalListSortingStrategy}>
                        <ul className="mt-4 space-y-3">
                            {visibleComponents.map((component) => (
                                <SortableComponent key={component.id} component={component}
                                                   position={orderedComponents.indexOf(component) + 1}
                                                   types={types}
                                                   filter={filter}
                                                   search={search}
                                                   draggable={sort === 'order'}
                                                   isEditing={editingComponent?.id === component.id}
                                                   onEdit={openEditForm}
                                                   onCancelEdit={closeForm}
                                                   onToggleArchive={toggleArchive} />
                            ))}
                        </ul>
                    </SortableContext>
                </DndContext>
            )}
        </AppLayout>
    );
}
