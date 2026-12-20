import AppLayout from "../../Layouts/AppLayout.jsx";
import {useEffect, useState} from "react";
import {router, useForm} from "@inertiajs/react";
import {DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors} from "@dnd-kit/core";
import {restrictToParentElement, restrictToVerticalAxis} from "@dnd-kit/modifiers";
import {SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy} from "@dnd-kit/sortable";
import {CSS} from "@dnd-kit/utilities";
import {toDatetimeLocalValue, formatDateTime} from '../../utils/toDatetimeLocalValue.js';
import {DEFAULT_BASE_COLOR, colorScale, normalizeHex, readableTextOn} from '../../Utils/colorShades.js';

function PaletteBar({habits}) {

    const [baseColor, setBaseColor] = useState(habits[0]?.color || DEFAULT_BASE_COLOR);
    const [applying, setApplying] = useState(false);

    const normalized = normalizeHex(baseColor);
    const scale = colorScale(normalized ?? DEFAULT_BASE_COLOR, habits.length);

    function apply() {
        setApplying(true);

        router.put('/habits/recolor', {
            colors: habits.map((habit, index) => ({id: habit.id, color: scale[index]})),
        }, {
            preserveScroll: true,
            onFinish: () => setApplying(false),
        });
    }

    return (
        <div className="my-4 rounded-md border border-gray-200 bg-white p-4">
            <div className="flex items-end gap-3">
                <div>
                    <label htmlFor="baseColor" className="block">Base color</label>
                    <input id="baseColor" type="text"
                           value={baseColor}
                           onChange={(e) => setBaseColor(e.target.value)}
                           placeholder={DEFAULT_BASE_COLOR}
                           spellCheck="false"
                           className="mt-1 font-mono"/>
                </div>

                <input type="color"
                       value={normalized ?? DEFAULT_BASE_COLOR}
                       onChange={(e) => setBaseColor(e.target.value)}
                       aria-label="Pick base color"/>

                <button type="button" onClick={apply} disabled={!normalized || applying || habits.length === 0}>
                    {applying ? 'Applying…' : 'Apply shades'}
                </button>

                {!normalized && <p className="error">Type a hex color like #4f46e5</p>}
            </div>

            {habits.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                    {habits.map((habit, index) => (
                        <span key={habit.id}
                              className="rounded px-2 py-1 text-xs"
                              style={{backgroundColor: scale[index], color: readableTextOn(scale[index])}}>
                            {index + 1}) {habit.name}
                        </span>
                    ))}
                </div>
            )}
        </div>
    )
}

function HabitForm({habit, onCancel}) {

    const {data, setData, post, put, processing, errors, reset} = useForm({
        name: habit?.name ?? '',
        order: habit?.order ?? '',
        color: habit?.color ?? '',
        ends_at: habit?.ends_at ? toDatetimeLocalValue(new Date(habit.ends_at)) : '',
    })

    function submit(e) {
        e.preventDefault();

        const options = {
            onSuccess: () => {
                reset();
                onCancel();
            }
        }

        if(habit){
            put(`/habits/${habit.id}`, options)
        }else {
            post(`/habits`,options)
        }
    }

    return (
        <form onSubmit={submit} className="my-4 rounded-md border border-gray-200 bg-white p-4 grid grid-cols-2 gap-6">
            <div>
                <label htmlFor="name" className="block">Name</label>
                <input id="name" type="text"
                       value={data.name}
                       onChange={(e) => setData('name', e.target.value)}
                       className="mt-1"/>
                {errors.name && <p className="mt-1 error">{errors.name}</p>}
            </div>

            <div>
                <label htmlFor="order" className="block">Order</label>
                <input id="order" type="number"
                       value={data.order}
                       onChange={(e) => setData('order', e.target.value)}
                       className="mt-1"/>
                {errors.order && <p className="mt-1 error">{errors.order}</p>}
            </div>

            <div>
                <label htmlFor="ends_at" className="block">Ends at</label>
                <input id="ends_at" type="datetime-local"
                       value={data.ends_at}
                       onChange={(e) => setData('ends_at', e.target.value)}
                       className="mt-1"/>
                {errors.ends_at && <p className="mt-1 error">{errors.ends_at}</p>}
            </div>

            <div>
                <label htmlFor="color" className="block">Color</label>
                <input id="color" type="color"
                       value={data.color}
                       onChange={(e) => setData('color', e.target.value)}
                       className="mt-1"/>
                {errors.color && <p className="mt-1 error">{errors.color}</p>}
            </div>

            <div className="flex justify-end gap-2">
                <button type="button" onClick={onCancel} className="cancel">
                    Cancel
                </button>
                <button type="submit" disabled={processing}>Save</button>
            </div>


        </form>
    )
}

function SortableHabit({habit, position, onEdit}) {

    const {attributes, listeners, setNodeRef, transform, transition, isDragging} = useSortable({id: habit.id});

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : 1,
    };

    return (
        <li ref={setNodeRef} style={style} className="bg-white px-4 py-1">
            <div className="flex items-baseline justify-between">
                <h3 className="flex items-baseline gap-2 font-medium text-gray-900">
                    <button type="button" {...attributes} {...listeners}
                            className="transparent cursor-grab touch-none px-1 text-gray-400 active:cursor-grabbing"
                            aria-label={`Reorder ${habit.name}`}>
                        ⠿
                    </button>
                    <span className="inline-block h-3 w-3 rounded-full border border-black/10"
                          style={{backgroundColor: habit.color || 'transparent'}}/>
                    {position}) {habit.name}
                </h3>
                <div className="flex items-centr gap-3">
                    { formatDateTime(habit.ends_at) }
                </div>
                <button type="button" onClick={() => onEdit(habit)} className="transparent p-2 text-black" style={habit.color ? { backgroundColor: habit.color } : undefined}>Edit</button>
            </div>
        </li>
    )
}

export default function Index({habits}) {

    const [showForm, setShowForm] = useState(false);
    const [editingHabit, setEditingHabit] = useState(null);
    const [orderedHabits, setOrderedHabits] = useState(habits);

    useEffect(() => setOrderedHabits(habits), [habits]);

    const sensors = useSensors(
        useSensor(PointerSensor, {activationConstraint: {distance: 5}}),
        useSensor(KeyboardSensor, {coordinateGetter: sortableKeyboardCoordinates}),
    );

    function handleDragEnd({active, over}) {
        if (!over || active.id === over.id) {
            return;
        }

        const oldIndex = orderedHabits.findIndex((habit) => habit.id === active.id);
        const newIndex = orderedHabits.findIndex((habit) => habit.id === over.id);
        const reordered = arrayMove(orderedHabits, oldIndex, newIndex);

        setOrderedHabits(reordered);

        router.put('/habits/reorder', {ids: reordered.map((habit) => habit.id)}, {
            preserveScroll: true,
            preserveState: true,
            onError: () => setOrderedHabits(habits),
        });
    }

    function openCreateForm() {
        setEditingHabit(null);
        setShowForm(true)
    }
    function openEditForm(habit) {
        setEditingHabit(habit)
        setShowForm(true)
    }

    function closeForm() {
        setEditingHabit(null)
        setShowForm(false)
    }

    return (
        <AppLayout>
            <div className="flex items-centr justify-between">
                <h1>Habits</h1>

                {!showForm && (
                    <button type="button" onClick={openCreateForm}>
                        Add Habit
                    </button>
                )}
            </div>


            <PaletteBar habits={orderedHabits}/>

            {showForm && <HabitForm habit={editingHabit} onCancel={closeForm}/>}

            {orderedHabits.length === 0 ?
                (
                    <p>No habits yet.</p>
                ) :
                (
                    <DndContext sensors={sensors} collisionDetection={closestCenter}
                                modifiers={[restrictToVerticalAxis, restrictToParentElement]}
                                onDragEnd={handleDragEnd}>
                        <SortableContext items={orderedHabits.map((habit) => habit.id)} strategy={verticalListSortingStrategy}>
                            <ul className="mt-4 divide-y divide-gray-200 rounded-md border border-gray-200 ">
                                {orderedHabits.map((habit, index) => (
                                    <SortableHabit key={habit.id} habit={habit} position={index + 1} onEdit={openEditForm}/>
                                ))}
                            </ul>
                        </SortableContext>
                    </DndContext>
                )
            }

        </AppLayout>
    )
}
