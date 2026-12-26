<?php

namespace App\Http\Controllers;

use App\Enums\QuestionType;
use App\Models\Diary;
use App\Models\Question;
use App\Models\QuestionComponent;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class DiaryController extends Controller
{
    public function index(): Response
    {
        $diaries = Diary::query()
            ->withCount('questionComponents')
            ->orderBy('date', 'desc')
            ->get()
            ->map(fn (Diary $diary) => [
                'id' => $diary->id,
                'date' => $diary->date->toDateString(),
                'description' => $diary->description,
                'question_components_count' => $diary->question_components_count,
            ]);

        return Inertia::render('Diaries/Index', [
            'diaries' => $diaries,
            'selectableComponents' => $this->selectableComponents(),
        ]);
    }

    public function show(Diary $diary): Response
    {
        return Inertia::render('Diaries/Show', [
            'diary' => [
                'id' => $diary->id,
                'date' => $diary->date->toDateString(),
                'description' => $diary->description,
                'groups' => $diary->groupedQuestions(),
            ],
            'selectableComponents' => $this->selectableComponents(),
            'maxScore' => QuestionType::MAX_SCORE,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'date' => ['required', 'date', Rule::unique('diaries', 'date')],
            'description' => ['nullable', 'string'],
            'question_component_ids' => ['array'],
            'question_component_ids.*' => [
                'integer',
                Rule::exists('question_components', 'id')->where('is_archived', false),
            ],
        ]);

        $diary = DB::transaction(function () use ($validated) {
            $diary = Diary::create(Arr::only($validated, ['date', 'description']));

            $diary->questionComponents()->attach($this->pivotOrder($validated['question_component_ids'] ?? []));
            $this->syncResponses($diary, []);

            return $diary;
        });

        return redirect()->route('diaries.show', $diary);
    }

    public function update(Request $request, Diary $diary): RedirectResponse
    {
        $validated = $request->validate([
            'date' => ['required', 'date', Rule::unique('diaries', 'date')->ignore($diary)],
            'description' => ['nullable', 'string'],
            'question_component_ids' => ['array'],
            'question_component_ids.*' => ['integer', 'exists:question_components,id'],
            'responses' => ['array'],
            'responses.*.question_id' => ['required', 'integer', 'exists:questions,id'],
            'responses.*.answer' => ['nullable', 'string'],
            'responses.*.score' => [
                'nullable',
                'integer',
                'min:'.QuestionType::MIN_SCORE,
                'max:'.QuestionType::MAX_SCORE,
            ],
        ]);

        DB::transaction(function () use ($diary, $validated) {
            $diary->update(Arr::only($validated, ['date', 'description']));
            $diary->questionComponents()->sync($this->pivotOrder($validated['question_component_ids'] ?? []));
            $diary->unsetRelation('questionComponents');

            $this->syncResponses($diary, $validated['responses'] ?? []);
        });

        return redirect()->back();
    }

    public function destroy(Diary $diary): RedirectResponse
    {
        $diary->delete();

        return redirect()->route('diaries.index');
    }

    /**
     * Keep one response row per question still asked by the diary's groups, so
     * detaching a group drops the answers it collected.
     *
     * @param  list<array{question_id: int, answer?: ?string, score?: ?int}>  $responses
     */
    private function syncResponses(Diary $diary, array $responses): void
    {
        $questions = Question::query()
            ->whereIn('question_component_id', $diary->questionComponents()->pluck('question_components.id'))
            ->get()
            ->keyBy('id');

        $submitted = collect($responses)->keyBy('question_id');

        $diary->responses()->whereNotIn('question_id', $questions->keys())->delete();

        $answered = $diary->responses()->pluck('question_id');

        foreach ($questions as $questionId => $question) {
            if ($question->is_archived && ! $answered->contains($questionId)) {
                continue;
            }

            $response = $submitted->get($questionId, []);
            $isScore = $question->type === QuestionType::Score;

            $diary->responses()->updateOrCreate(['question_id' => $questionId], [
                'answer' => $isScore ? null : ($response['answer'] ?? null),
                'score' => $isScore ? ($response['score'] ?? null) : null,
            ]);
        }
    }

    /**
     * @param  list<int>  $ids
     * @return array<int, array{order: int}>
     */
    private function pivotOrder(array $ids): array
    {
        return collect($ids)
            ->mapWithKeys(fn (int $id, int $index) => [$id => ['order' => $index + 1]])
            ->all();
    }

    /**
     * @return list<array{id: int, name: string, questions: list<array{id: int, question: string, type: string}>}>
     */
    private function selectableComponents(): array
    {
        return QuestionComponent::query()
            ->selectable()
            ->with(['questions' => fn ($query) => $query->where('is_archived', false)])
            ->orderBy('order')
            ->orderBy('id')
            ->get()
            ->map(fn (QuestionComponent $component) => [
                'id' => $component->id,
                'name' => $component->name,
                'questions' => $component->questions->map(fn (Question $question) => [
                    'id' => $question->id,
                    'question' => $question->question,
                    'type' => $question->type->value,
                ])->all(),
            ])
            ->all();
    }
}
