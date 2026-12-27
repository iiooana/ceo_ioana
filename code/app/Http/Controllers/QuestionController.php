<?php

namespace App\Http\Controllers;

use App\Enums\QuestionType;
use App\Models\Question;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class QuestionController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);
        $data['order'] ??= (int) Question::where('question_component_id', $data['question_component_id'])->max('order') + 1;

        Question::create($data);

        return redirect()->back();
    }

    public function update(Request $request, Question $question): RedirectResponse
    {
        $question->update($this->validated($request));

        return redirect()->back();
    }

    public function reorder(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array'],
            'ids.*' => ['integer', 'exists:questions,id'],
        ]);

        Question::withoutTimestamps(function () use ($validated) {
            foreach ($validated['ids'] as $position => $id) {
                Question::whereKey($id)->update(['order' => $position + 1]);
            }
        });

        return redirect()->back();
    }

    /**
     * @return array{question_component_id: int, question: string, type: string, is_archived: bool, order: ?int}
     */
    private function validated(Request $request): array
    {
        return $request->validate([
            'question_component_id' => ['required', 'integer', 'exists:question_components,id'],
            'question' => ['required', 'string', 'max:2000'],
            'type' => ['required', Rule::enum(QuestionType::class)],
            'is_archived' => ['required', 'boolean'],
            'order' => ['nullable', 'integer', 'min:1'],
        ]);
    }
}
