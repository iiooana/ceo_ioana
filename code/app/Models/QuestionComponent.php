<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'is_archived', 'order'])]
class QuestionComponent extends Model
{
    public function questions(): HasMany
    {
        return $this->hasMany(Question::class)->orderBy('order')->orderBy('id');
    }

    public function diaries(): BelongsToMany
    {
        return $this->belongsToMany(Diary::class)->withPivot('order')->withTimestamps();
    }

    /**
     * Keep the components that may still be picked for a new diary.
     */
    #[Scope]
    public function selectable(Builder $query): Builder
    {
        return $query->where('is_archived', false);
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_archived' => 'boolean',
            'order' => 'integer',
        ];
    }
}
