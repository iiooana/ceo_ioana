<?php

namespace App\Http\Controllers;

use App\Models\Goal;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class GoalController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'archived' => ['nullable', 'boolean'],
            'completed' => ['nullable', 'boolean'],
        ]);

        $showArchived = $request->boolean('archived');
        $showCompleted = $request->boolean('completed');

        $goals = Goal::query()
            ->overlapping($filters['from'] ?? null, $filters['to'] ?? null)
            ->when(! $showArchived, fn (Builder $query) => $query->where('is_archived', false))
            ->when(! $showCompleted, fn (Builder $query) => $query->whereNull('completed_at'))
            ->withCount('activities')
            ->with(['activities' => fn ($query) => $query->whereNotNull(['starts_at', 'ends_at'])])
            ->orderBy('order')
            ->orderBy('created_at', 'desc')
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
            ]);

        return Inertia::render('Goals/Index', [
            'goals' => $goals,
            'filters' => [
                'from' => $filters['from'] ?? '',
                'to' => $filters['to'] ?? '',
                'archived' => $showArchived,
                'completed' => $showCompleted,
            ],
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

        foreach ($validated['ids'] as $position => $id) {
            Goal::whereKey($id)->update(['order' => $position + 1]);
        }

        return redirect()->back();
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
