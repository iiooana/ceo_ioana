<?php

namespace App\Http\Controllers;

use App\Enums\QuestionType;
use App\Models\Question;
use App\Models\QuestionComponent;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class QuestionComponentController extends Controller
{
    public function index(): Response
    {
        $components = QuestionComponent::query()
            ->with('questions')
            ->withCount('diaries')
            ->orderBy('order')
            ->orderBy('id')
            ->get()
            ->map(fn (QuestionComponent $component) => [
                'id' => $component->id,
                'name' => $component->name,
                'is_archived' => $component->is_archived,
                'order' => $component->order,
                'diaries_count' => $component->diaries_count,
                'created_at' => $component->created_at?->toIso8601String(),
                'updated_at' => $component->updated_at?->toIso8601String(),
                'questions' => $component->questions->map(fn (Question $question) => [
                    'id' => $question->id,
                    'question' => $question->question,
                    'type' => $question->type->value,
                    'is_archived' => $question->is_archived,
                    'order' => $question->order,
                ]),
            ]);

        return Inertia::render('QuestionComponents/Index', [
            'components' => $components,
            'types' => array_column(QuestionType::cases(), 'value'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);
        $data['order'] ??= (int) QuestionComponent::max('order') + 1;

        QuestionComponent::create($data);

        return redirect()->back();
    }

    public function update(Request $request, QuestionComponent $questionComponent): RedirectResponse
    {
        $questionComponent->update($this->validated($request));

        return redirect()->back();
    }

    public function reorder(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array'],
            'ids.*' => ['integer', 'exists:question_components,id'],
        ]);

        QuestionComponent::withoutTimestamps(function () use ($validated) {
            foreach ($validated['ids'] as $position => $id) {
                QuestionComponent::whereKey($id)->update(['order' => $position + 1]);
            }
        });

        return redirect()->back();
    }

    /**
     * @return array{name: string, is_archived: bool, order: ?int}
     */
    private function validated(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:500'],
            'is_archived' => ['required', 'boolean'],
            'order' => ['nullable', 'integer', 'min:1'],
        ]);
    }
}
