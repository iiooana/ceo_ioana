<?php

namespace App\Http\Controllers;

use App\Models\Activity;
use App\Models\Goal;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ActivityController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(): Response
    {
        return Inertia::render('Activities/Index', [
            'activities' => Activity::orderBy('starts_at', 'desc')->limit(25)->get(),
            'hoursStats' => Activity::hoursStats(),
            'goals' => Goal::orderBy('is_archived')->orderBy('order')->get(['id', 'name', 'is_archived', 'completed_at']),
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request): RedirectResponse
    {
        Activity::create($this->validated($request));

        return redirect()->back();
    }

    /**
     * Display the specified resource.
     */
    public function show(Activity $activity): Response
    {
        return Inertia::render('Activities/Show', [
            'activity' => $activity,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Activity $activity): RedirectResponse
    {
        $activity->update($this->validated($request));

        return redirect()->back();
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Activity $activity): RedirectResponse
    {
        $activity->delete();

        return redirect()->back();
    }

    /**
     * @return array{goal_id: ?int, title: string, description: ?string, starts_at: string, ends_at: ?string}
     */
    private function validated(Request $request): array
    {
        return $request->validate([
            'goal_id' => ['nullable', 'integer', 'exists:goals,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'starts_at' => ['required', 'date'],
            'ends_at' => ['nullable', 'date', 'after:starts_at'],
        ]);
    }
}
