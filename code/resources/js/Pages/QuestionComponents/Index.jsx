import { router, useForm } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import AppLayout from '../../Layouts/AppLayout';
import DiaryTabs from '../../Components/DiaryTabs.jsx';

const TYPE_LABELS = {
    text: 'Text',
    score: 'Score 0-10',
};

function ComponentForm({ component, onCancel }) {
    const { data, setData, post, put, processing, errors, reset } = useForm({
        name: component?.name ?? '',
        is_archived: component?.is_archived ?? false,
        order: component?.order ?? '',
    });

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

    return (
        <form onSubmit={submit} className="my-4 rounded-md border border-gray-200 bg-white p-4">
            <div className="grid grid-cols-2 gap-6">
                <div>
                    <label htmlFor="name" className="block">Name</label>
                    <input id="name" type="text"
                           value={data.name}
                           onChange={(event) => setData('name', event.target.value)}
                           className="mt-1" />
                    {errors.name && <p className="mt-1 error">{errors.name}</p>}
                </div>

                <label htmlFor="is_archived" className="flex items-end gap-2 pb-2">
                    <input id="is_archived" type="checkbox"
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
    const { data, setData, post, put, processing, errors, reset } = useForm({
        question_component_id: componentId,
        question: question?.question ?? '',
        type: question?.type ?? types[0],
        is_archived: question?.is_archived ?? false,
        order: question?.order ?? '',
    });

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
                <textarea id={`question-text-${question?.id ?? 'new'}`} rows="2"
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

    return (
        <li ref={setNodeRef} style={style} className="flex items-start justify-between gap-3 py-2">
            <div className="flex items-start gap-2">
                <button type="button" {...attributes} {...listeners}
                        className="transparent cursor-grab touch-none px-1 text-gray-400 active:cursor-grabbing"
                        aria-label={`Reorder question ${position}`}>
                    ⠿
                </button>
                <span className={`text-sm whitespace-pre-line ${question.is_archived ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
                    {position}) {question.question}
                </span>
            </div>

            <div className="flex shrink-0 items-center gap-2">
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                    {TYPE_LABELS[question.type] ?? question.type}
                </span>
                <button type="button" className="action archive" onClick={() => onToggleArchive(question)}>
                    {question.is_archived ? 'Unarchive' : 'Archive'}
                </button>
                <button type="button" className="action edit" onClick={() => onEdit(question)}>Edit</button>
            </div>
        </li>
    );
}

function SortableComponent({ component, position, types, onEdit, onToggleArchive }) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: component.id });
    const [addingQuestion, setAddingQuestion] = useState(false);
    const [editingQuestion, setEditingQuestion] = useState(null);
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

    return (
        <li ref={setNodeRef} style={style} className="rounded-md border border-gray-200 bg-white p-4">
            <div className="flex items-baseline justify-between">
                <h2 className="flex items-baseline gap-2 font-medium text-gray-900">
                    <button type="button" {...attributes} {...listeners}
                            className="transparent cursor-grab touch-none px-1 text-gray-400 active:cursor-grabbing"
                            aria-label={`Reorder ${component.name}`}>
                        ⠿
                    </button>
                    <span className={component.is_archived ? 'text-gray-400' : ''}>
                        {position}) {component.name}
                    </span>
                    {component.is_archived && (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                            archived
                        </span>
                    )}
                    {component.diaries_count > 0 && (
                        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700">
                            used in {component.diaries_count}
                        </span>
                    )}
                </h2>

                <div className="flex items-center gap-2">
                    <button type="button" className="action archive" onClick={() => onToggleArchive(component)}>
                        {component.is_archived ? 'Unarchive' : 'Archive'}
                    </button>
                    <button type="button" className="action edit" onClick={() => onEdit(component)}>Edit</button>
                </div>
            </div>

            {orderedQuestions.length === 0 ? (
                <p className="mt-2">No questions yet.</p>
            ) : (
                <DndContext sensors={sensors} collisionDetection={closestCenter}
                            modifiers={[restrictToVerticalAxis, restrictToParentElement]}
                            onDragEnd={handleDragEnd}>
                    <SortableContext items={orderedQuestions.map((question) => question.id)} strategy={verticalListSortingStrategy}>
                        <ul className="mt-2 divide-y divide-gray-100">
                            {orderedQuestions.map((question, index) => (
                                editingQuestion?.id === question.id ? (
                                    <li key={question.id} className="py-2">
                                        <QuestionForm componentId={component.id} question={question} types={types}
                                                      onCancel={() => setEditingQuestion(null)} />
                                    </li>
                                ) : (
                                    <SortableQuestion key={question.id} question={question} position={index + 1}
                                                      onEdit={setEditingQuestion}
                                                      onToggleArchive={toggleQuestionArchive} />
                                )
                            ))}
                        </ul>
                    </SortableContext>
                </DndContext>
            )}

            {addingQuestion ? (
                <QuestionForm componentId={component.id} types={types} onCancel={() => setAddingQuestion(false)} />
            ) : (
                <button type="button" className="transparent mt-2" onClick={() => setAddingQuestion(true)}>
                    Add question
                </button>
            )}
        </li>
    );
}

export default function Index({ components, types }) {
    const [showForm, setShowForm] = useState(false);
    const [editingComponent, setEditingComponent] = useState(null);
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

    function openCreateForm() {
        setEditingComponent(null);
        setShowForm(true);
    }

    function openEditForm(component) {
        setEditingComponent(component);
        setShowForm(true);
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

            <DiaryTabs />

            <p className="mt-4">
                Archived groups stay out of new diary entries but keep showing on the entries that already use them.
            </p>

            {showForm && <ComponentForm component={editingComponent} onCancel={closeForm} />}

            {orderedComponents.length === 0 ? (
                <p className="mt-4">No question groups yet.</p>
            ) : (
                <DndContext sensors={sensors} collisionDetection={closestCenter}
                            modifiers={[restrictToVerticalAxis, restrictToParentElement]}
                            onDragEnd={handleDragEnd}>
                    <SortableContext items={orderedComponents.map((component) => component.id)} strategy={verticalListSortingStrategy}>
                        <ul className="mt-4 space-y-3">
                            {orderedComponents.map((component, index) => (
                                <SortableComponent key={component.id} component={component} position={index + 1}
                                                   types={types}
                                                   onEdit={openEditForm}
                                                   onToggleArchive={toggleArchive} />
                            ))}
                        </ul>
                    </SortableContext>
                </DndContext>
            )}
        </AppLayout>
    );
}
