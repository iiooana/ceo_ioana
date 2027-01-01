<?php

namespace App\Http\Controllers;

use App\Models\Activity;
use App\Models\Goal;
use App\Models\Habit;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class GoalController extends Controller
{
    private const SORTS = ['order', 'start', 'updated', 'created'];

    private const STATUSES = ['active', 'completed', 'archived', 'archived_completed'];

    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'status' => ['nullable', 'array'],
            'status.*' => [Rule::in(self::STATUSES)],
            'sort' => ['nullable', Rule::in(self::SORTS)],
            'goal' => ['nullable', 'integer', 'exists:goals,id'],
            'goal_id' => ['nullable', 'integer', 'exists:goals,id'],
        ]);

        $statuses = array_values(array_unique($filters['status'] ?? ['active']));
        $sort = $filters['sort'] ?? 'start';
        $goalId = $filters['goal_id'] ?? null;

        $goals = Goal::query()
            ->when($goalId,
                fn (Builder $query) => $query->whereKey($goalId),
                fn (Builder $query) => $query
                    ->overlapping($filters['from'] ?? null, $filters['to'] ?? null)
                    ->where(function (Builder $query) use ($statuses) {
                        foreach ($statuses as $status) {
                            $query->orWhere(fn (Builder $query) => $this->applyStatus($query, $status));
                        }
                    }))
            ->withCount('activities')
            ->with(['activities' => fn ($query) => $query->orderBy('starts_at', 'desc')])
            ->when($sort === 'order', fn (Builder $query) => $query->orderBy('order')->orderBy('created_at', 'desc'))
            ->when($sort === 'start', fn (Builder $query) => $query
                ->orderByRaw('starts_at is null')
                ->orderBy('starts_at')
                ->orderBy('created_at', 'desc'))
            ->when($sort === 'updated', fn (Builder $query) => $query->orderBy('updated_at', 'desc'))
            ->when($sort === 'created', fn (Builder $query) => $query->orderBy('created_at', 'desc'))
            ->get()
            ->map(fn (Goal $goal) => [
                'id' => $goal->id,
                'name' => $goal->name,
                'description' => $goal->description,
                'is_archived' => $goal->is_archived,
                'starts_at' => $goal->starts_at,
                'ends_at' => $goal->ends_at,
                'completed_at' => $goal->completed_at,
                'order' => $goal->order,
                'estimated_duration' => $goal->estimated_duration,
                'activities_count' => $goal->activities_count,
                'tracked_duration' => $goal->trackedMinutes(),
                'created_at' => $goal->created_at,
                'updated_at' => $goal->updated_at,
            ]);

        return Inertia::render('Goals/Index', [
            'goals' => $goals,
            'filters' => [
                'from' => $filters['from'] ?? '',
                'to' => $filters['to'] ?? '',
                'status' => $statuses,
                'sort' => $sort,
                'goal_id' => $goalId,
            ],
            'statuses' => self::STATUSES,
            'baseColor' => Habit::orderBy('order')->value('color'),
            'goalActivities' => Inertia::optional(fn () => Activity::where('goal_id', $filters['goal'] ?? 0)
                ->orderBy('starts_at', 'desc')
                ->get(['id', 'goal_id', 'title', 'description', 'starts_at', 'ends_at'])),
            'goalOptions' => Inertia::optional(fn () => Goal::orderBy('is_archived')
                ->orderBy('order')
                ->get(['id', 'name', 'is_archived', 'completed_at'])),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);
        $data['order'] ??= (int) Goal::max('order') + 1;

        Goal::create($data);

        return redirect()->back();
    }

    public function update(Request $request, Goal $goal): RedirectResponse
    {
        $goal->update($this->validated($request));

        return redirect()->back();
    }

    public function reorder(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array'],
            'ids.*' => ['integer', 'exists:goals,id'],
        ]);

        $slots = Goal::whereIn('id', $validated['ids'])
            ->orderBy('order')
            ->pluck('order')
            ->all();

        Goal::withoutTimestamps(function () use ($validated, $slots) {
            foreach ($validated['ids'] as $position => $id) {
                Goal::whereKey($id)->update(['order' => $slots[$position] ?? $position + 1]);
            }
        });

        return redirect()->back();
    }

    private function applyStatus(Builder $query, string $status): Builder
    {
        return match ($status) {
            'active' => $query->where('is_archived', false)->whereNull('completed_at'),
            'completed' => $query->where('is_archived', false)->whereNotNull('completed_at'),
            'archived' => $query->where('is_archived', true)->whereNull('completed_at'),
            'archived_completed' => $query->where('is_archived', true)->whereNotNull('completed_at'),
        };
    }

    /**
     * @return array{name: string, description: ?string, is_archived: bool, starts_at: ?string, ends_at: ?string, completed_at: ?string, order: ?int, estimated_duration: ?int}
     */
    private function validated(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:500'],
            'description' => ['nullable', 'string'],
            'is_archived' => ['required', 'boolean'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'completed_at' => ['nullable', 'date'],
            'order' => ['nullable', 'integer', 'min:1'],
            'estimated_duration' => ['nullable', 'integer', 'min:0'],
        ]);
    }
}
