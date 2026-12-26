<?php

namespace App\Models;

use App\Enums\QuestionType;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['question_component_id', 'question', 'type', 'is_archived', 'order'])]
class Question extends Model
{
    public function questionComponent(): BelongsTo
    {
        return $this->belongsTo(QuestionComponent::class);
    }

    public function responses(): HasMany
    {
        return $this->hasMany(DiaryResponse::class);
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'question_component_id' => 'integer',
            'type' => QuestionType::class,
            'is_archived' => 'boolean',
            'order' => 'integer',
        ];
    }
}
