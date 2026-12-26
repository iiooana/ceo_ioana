<?php

namespace App\Models;

use Database\Factories\GoalFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'description', 'is_archived', 'starts_at', 'ends_at', 'completed_at', 'order', 'estimated_duration'])]
class Goal extends Model
{
    /** @use HasFactory<GoalFactory> */
    use HasFactory;

    public function activities(): HasMany
    {
        return $this->hasMany(Activity::class);
    }

    /**
     * Keep goals whose own period overlaps the given one, treating a missing
     * date as open ended on that side.
     */
    #[Scope]
    public function overlapping(Builder $query, ?string $from, ?string $to): Builder
    {
        return $query
            ->when($to, fn (Builder $query, string $to) => $query->where(
                fn (Builder $query) => $query->whereNull('starts_at')->orWhereDate('starts_at', '<=', $to)
            ))
            ->when($from, fn (Builder $query, string $from) => $query->where(
                fn (Builder $query) => $query->whereNull('ends_at')->orWhereDate('ends_at', '>=', $from)
            ));
    }

    public function trackedMinutes(): int
    {
        return (int) $this->activities
            ->whereNotNull('starts_at')
            ->whereNotNull('ends_at')
            ->sum(fn (Activity $activity) => $activity->starts_at->diffInMinutes($activity->ends_at));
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
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'completed_at' => 'datetime',
            'order' => 'integer',
            'estimated_duration' => 'integer',
        ];
    }
}
