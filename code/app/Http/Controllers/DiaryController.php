<?php

namespace App\Http\Controllers;

use App\Enums\QuestionType;
use App\Models\Diary;
use App\Models\Question;
use App\Models\QuestionComponent;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class DiaryController extends Controller
{
    private const STATUSES = ['active', 'deleted'];

    private const PER_PAGE = 15;

    private const DEFAULT_RANGE_DAYS = 14;

    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'status' => ['nullable', 'array'],
            'status.*' => [Rule::in(self::STATUSES)],
            'all' => ['nullable', 'boolean'],
        ]);

        $statuses = array_values(array_unique($filters['status'] ?? ['active']));

        $from = $filters['from'] ?? null;
        $to = $filters['to'] ?? null;
        $showsAllTime = (bool) ($filters['all'] ?? false);
        $usesDefaultRange = ! $showsAllTime && $from === null && $to === null;

        if ($usesDefaultRange) {
            $from = today()->subDays(self::DEFAULT_RANGE_DAYS - 1)->toDateString();
        }

        $diaries = Diary::query()
            ->when(in_array('deleted', $statuses, true), fn (Builder $query) => in_array('active', $statuses, true)
                ? $query->withTrashed()
                : $query->onlyTrashed())
            ->when($from, fn (Builder $query, string $date) => $query->whereDate('date', '>=', $date))
            ->when($to, fn (Builder $query, string $date) => $query->whereDate('date', '<=', $date))
            ->with('questionComponents')
            ->withCount([
                'questionComponents',
                'responses',
                'responses as answered_count' => fn (Builder $query) => $query->where(
                    fn (Builder $answered) => $answered->whereNotNull('answer')->orWhereNotNull('score'),
                ),
            ])
            ->orderBy('date', 'desc')
            ->paginate(self::PER_PAGE)
            ->withQueryString()
            ->through(fn (Diary $diary) => [
                'id' => $diary->id,
                'date' => $diary->date->toDateString(),
                'description' => $diary->description,
                'groups' => $diary->questionComponents->pluck('name')->all(),
                'question_components_count' => $diary->question_components_count,
                'questions_count' => $diary->responses_count,
                'answered_count' => $diary->answered_count,
                'deleted_at' => $diary->deleted_at?->toDateTimeString(),
            ]);

        return Inertia::render('Diaries/Index', [
            'diaries' => $diaries,
            'selectableComponents' => $this->selectableComponents(),
            'filters' => [
                'from' => $from ?? '',
                'to' => $to ?? '',
                'status' => $statuses,
                'range' => match (true) {
                    $showsAllTime => 'all',
                    $usesDefaultRange => 'default',
                    default => 'custom',
                },
            ],
            'statuses' => self::STATUSES,
            'defaultRangeDays' => self::DEFAULT_RANGE_DAYS,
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
                'extra_questions' => $diary->extraQuestionList(),
            ],
            'selectableComponents' => $this->selectableComponents(),
            'maxScore' => QuestionType::MAX_SCORE,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'date' => ['required', 'date', Rule::unique('diaries', 'date')->whereNull('deleted_at')],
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
            'date' => ['required', 'date', Rule::unique('diaries', 'date')->whereNull('deleted_at')->ignore($diary)],
            'description' => ['nullable', 'string'],
            'question_component_ids' => ['array'],
            'question_component_ids.*' => ['integer', 'exists:question_components,id'],
            'question_ids' => ['array'],
            'question_ids.*' => ['integer', 'exists:questions,id'],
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
            $diary->extraQuestions()->sync($this->pivotOrder($validated['question_ids'] ?? []));
            $diary->unsetRelation('questionComponents');
            $diary->unsetRelation('extraQuestions');

            $this->syncResponses($diary, $validated['responses'] ?? []);
        });

        return redirect()->back();
    }

    public function destroy(Diary $diary): RedirectResponse
    {
        $diary->delete();

        return redirect()->route('diaries.index');
    }

    public function restore(int $diary): RedirectResponse
    {
        $trashed = Diary::onlyTrashed()->findOrFail($diary);

        if (Diary::whereDate('date', $trashed->date)->exists()) {
            return redirect()->back()->withErrors([
                'restore' => 'There is already an entry for '.$trashed->date->toDateString().'.',
            ]);
        }

        $trashed->restore();

        return redirect()->back();
    }

    /**
     * Keep one response row per question still asked by the diary's groups or
     * picked on its own, so detaching either drops the answers it collected.
     *
     * @param  list<array{question_id: int, answer?: ?string, score?: ?int}>  $responses
     */
    private function syncResponses(Diary $diary, array $responses): void
    {
        $extraIds = $diary->extraQuestions()->pluck('questions.id');

        $questions = Question::query()
            ->where(fn (Builder $query) => $query
                ->whereIn('question_component_id', $diary->questionComponents()->pluck('question_components.id'))
                ->orWhereIn('id', $extraIds))
            ->get()
            ->keyBy('id');

        $submitted = collect($responses)->keyBy('question_id');

        $diary->responses()->whereNotIn('question_id', $questions->keys())->delete();

        $answered = $diary->responses()->pluck('question_id');

        foreach ($questions as $questionId => $question) {
            if ($question->is_archived && ! $answered->contains($questionId) && ! $extraIds->contains($questionId)) {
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
