<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Collection;

#[Fillable(['date', 'description'])]
class Diary extends Model
{
    use SoftDeletes;

    public function responses(): HasMany
    {
        return $this->hasMany(DiaryResponse::class);
    }

    public function questionComponents(): BelongsToMany
    {
        return $this->belongsToMany(QuestionComponent::class)
            ->withPivot('order')
            ->withTimestamps()
            ->orderByPivot('order')
            ->orderBy('question_components.order')
            ->orderBy('question_components.id');
    }

    /**
     * Questions picked one by one for this entry, outside of any group.
     */
    public function extraQuestions(): BelongsToMany
    {
        return $this->belongsToMany(Question::class)
            ->withPivot('order')
            ->withTimestamps()
            ->orderByPivot('order')
            ->orderBy('questions.id');
    }

    /**
     * The groups picked for this diary, each with its questions in question
     * order and the answer given to them. Archived groups and questions stay
     * visible here once they belong to the diary.
     *
     * @return Collection<int, array{id: int, name: string, is_archived: bool, questions: list<array{id: int, question: string, type: string, answer: ?string, score: ?int}>}>
     */
    public function groupedQuestions(): Collection
    {
        $this->loadMissing(['questionComponents.questions', 'responses']);

        $responses = $this->responses->keyBy('question_id');

        return $this->questionComponents->map(fn (QuestionComponent $component) => [
            'id' => $component->id,
            'name' => $component->name,
            'is_archived' => $component->is_archived,
            'questions' => $component->questions
                ->filter(fn (Question $question) => ! $question->is_archived || $responses->has($question->id))
                ->map(fn (Question $question) => [
                    'id' => $question->id,
                    'question' => $question->question,
                    'type' => $question->type->value,
                    'answer' => $responses->get($question->id)?->answer,
                    'score' => $responses->get($question->id)?->score,
                ])
                ->values()
                ->all(),
        ]);
    }

    /**
     * The single questions picked for this entry, with the answer given to them
     * and the group they were borrowed from.
     *
     * @return Collection<int, array{id: int, question: string, type: string, component_id: ?int, group: ?string, answer: ?string, score: ?int}>
     */
    public function extraQuestionList(): Collection
    {
        $this->loadMissing(['extraQuestions.questionComponent', 'responses']);

        $responses = $this->responses->keyBy('question_id');

        return $this->extraQuestions->map(fn (Question $question) => [
            'id' => $question->id,
            'question' => $question->question,
            'type' => $question->type->value,
            'component_id' => $question->question_component_id,
            'group' => $question->questionComponent?->name,
            'answer' => $responses->get($question->id)?->answer,
            'score' => $responses->get($question->id)?->score,
        ]);
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'date' => 'date',
        ];
    }
}
