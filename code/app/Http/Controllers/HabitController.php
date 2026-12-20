<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Response;
use App\Models\Habit;
use Inertia\Inertia;

class HabitController extends Controller
{
    public function index(): Response
    {
        //dd(Habit::orderBy('created_at','desc')->get());
        return Inertia::render('Habits/Index',[
           'habits' =>  Habit::orderBy('order')->orderBy('created_at','desc')->get()
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Habit::create($this->validated($request));

        return redirect()->back();
    }

    public function update(Request $request, Habit $habit): RedirectResponse
    {
        $habit->update($this->validated($request));

       return redirect()->back();
    }

    public function reorder(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array'],
            'ids.*' => ['integer', 'exists:habits,id'],
        ]);

        foreach ($validated['ids'] as $position => $id) {
            Habit::whereKey($id)->update(['order' => $position + 1]);
        }

        return redirect()->back();
    }

    public function recolor(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'colors' => ['required', 'array'],
            'colors.*.id' => ['required', 'integer', 'exists:habits,id'],
            'colors.*.color' => ['required', 'string', 'regex:/^#[0-9a-fA-F]{6}$/'],
        ]);

        foreach ($validated['colors'] as $habitColor) {
            Habit::whereKey($habitColor['id'])->update(['color' => strtolower($habitColor['color'])]);
        }

        return redirect()->back();
    }

    public function destroy(Habit $habit): RedirectResponse
    {
        $habit->delete();

        return redirect()->back();
    }

    private function validated(Request $request): array
    {
        return $request->validate([
           'name' => ['required','string','max:500'],
           'order' => ['nullable','integer'],
           'color' => ['nullable','string'],
           'ends_at' => ['nullable','date'],
        ]);
    }
}
