<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['diary_id', 'question_id', 'answer', 'score'])]
class DiaryResponse extends Model
{
    public function diary(): BelongsTo
    {
        return $this->belongsTo(Diary::class);
    }

    public function question(): BelongsTo
    {
        return $this->belongsTo(Question::class);
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'diary_id' => 'integer',
            'question_id' => 'integer',
            'score' => 'integer',
        ];
    }
}
