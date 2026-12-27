<?php

use App\Http\Controllers\ActivityController;
use App\Http\Controllers\DiaryController;
use App\Http\Controllers\GoalController;
use App\Http\Controllers\GraphController;
use App\Http\Controllers\HabitController;
use App\Http\Controllers\QuestionComponentController;
use App\Http\Controllers\QuestionController;
use App\Http\Controllers\TrackHabitController;
use App\Models\Activity;
use App\Models\Diary;
use App\Models\Habit;
use App\Models\TrackHabit;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    $rangeStart = today()->subDays(14)->startOfDay();

    $activitiesByDate = Activity::whereDate('starts_at', '>=', $rangeStart)
        ->whereNotNull(['starts_at', 'ends_at'])
        ->get()
        ->groupBy(fn (Activity $activity) => $activity->starts_at->toDateString());

    $lastDays = collect(range(0, 15))->map(function (int $daysAgo) use ($activitiesByDate) {
        $date = today()->subDays($daysAgo);
        $dayActivities = $activitiesByDate->get($date->toDateString(), collect());

        $totalMinutes = $dayActivities->sum(
            fn (Activity $activity) => $activity->starts_at->diffInMinutes($activity->ends_at)
        );

        return [
            'label' => match ($daysAgo) {
                0 => 'Today',
                1 => 'Yesterday',
                default => $date->format('l'),
            },
            'date' => $date->format('l, F j, Y'),
            'count' => $dayActivities->count(),
            'duration' => sprintf('%dh %dm', intdiv($totalMinutes, 60), $totalMinutes % 60),
            'firstStartsAt' => $dayActivities->min('starts_at')?->format('g:i A'),
            'lastEndsAt' => $dayActivities->max('ends_at')?->format('g:i A'),
        ];
    });

    $monthStart = today()->startOfMonth();

    $days = collect(range(1, today()->daysInMonth))->map(
        fn (int $day) => $monthStart->copy()->day($day)->format('Y-m-d')
    );

    $trackHabitsByHabitAndDate = TrackHabit::whereBetween('created_at', [$monthStart, $monthStart->copy()->endOfMonth()])
        ->get()
        ->groupBy(fn (TrackHabit $trackHabit) => $trackHabit->habit_id.'-'.$trackHabit->created_at->format('Y-m-d'));

    $habitGrid = Habit::where(fn ($query) => $query->whereNull('ends_at')->orWhere('ends_at', '>=', $monthStart))
        ->orderBy('order')
        ->get()
        ->map(function (Habit $habit) use ($days, $trackHabitsByHabitAndDate) {
            return [
                'id' => $habit->id,
                'name' => $habit->name,
                'color' => $habit->color,
                'tracks' => $days->mapWithKeys(function (string $date) use ($habit, $trackHabitsByHabitAndDate) {
                    return [$date => $trackHabitsByHabitAndDate->get("{$habit->id}-{$date}")?->first()?->id];
                }),
            ];
        });

    $lastDiary = Diary::orderBy('date', 'desc')->first();

    return Inertia::render('Dashboard', [
        'diary' => [
            'last_date' => $lastDiary?->date->toDateString(),
            'days_since' => $lastDiary ? (int) $lastDiary->date->diffInDays(today()) : null,
            'today_id' => Diary::firstWhere('date', today())?->id,
        ],
        'lastDays' => $lastDays,
        'hoursStats' => Activity::hoursStats(),
        'days' => $days,
        'habitGrid' => $habitGrid,
    ]);
})->name('dashboard');

Route::get('graphs', [GraphController::class, 'index'])->name('graphs.index');

Route::resource('activities', ActivityController::class)->only(['index', 'store', 'update']);
Route::get('diaries/questions', [QuestionComponentController::class, 'index'])->name('diaries.questions');
Route::put('diaries/{diary}/restore', [DiaryController::class, 'restore'])->name('diaries.restore');
Route::resource('diaries', DiaryController::class)->only(['index', 'show', 'store', 'update', 'destroy']);
Route::put('question-components/reorder', [QuestionComponentController::class, 'reorder'])->name('question-components.reorder');
Route::resource('question-components', QuestionComponentController::class)->only(['store', 'update']);
Route::put('questions/reorder', [QuestionController::class, 'reorder'])->name('questions.reorder');
Route::resource('questions', QuestionController::class)->only(['store', 'update']);
Route::put('goals/reorder', [GoalController::class, 'reorder'])->name('goals.reorder');
Route::resource('goals', GoalController::class)->only(['index', 'store', 'update']);
Route::put('habits/reorder', [HabitController::class, 'reorder'])->name('habits.reorder');
Route::put('habits/recolor', [HabitController::class, 'recolor'])->name('habits.recolor');
Route::resource('habits', HabitController::class)->only(['index', 'store', 'update']);
Route::resource('track-habits', TrackHabitController::class)->only(['store', 'destroy']);
