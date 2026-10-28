<?php

namespace App\Models;

use Database\Factories\ActivityFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['title', 'description', 'starts_at', 'ends_at'])]
class Activity extends Model
{
    /** @use HasFactory<ActivityFactory> */
    use HasFactory;

    /**
     * Total and average daily worked hours over several rolling windows.
     *
     * @return list<array{label: string, hours: string, average: string}>
     */
    public static function hoursStats(): array
    {
        $minutesByDaysAgo = static::whereDate('starts_at', '>=', today()->subDays(14))
            ->whereNotNull(['starts_at', 'ends_at'])
            ->get()
            ->groupBy(fn (Activity $activity) => (int) $activity->starts_at->copy()->startOfDay()->diffInDays(today()))
            ->map(fn ($activities) => $activities->sum(
                fn (Activity $activity) => (int) $activity->starts_at->diffInMinutes($activity->ends_at)
            ));

        $windows = [
            'Last 6 days + today' => [0, 6],
            'Last 7 days' => [1, 7],
            'Last 2-8 days' => [2, 8],
            'Week before' => [8, 14],
        ];

        return collect($windows)->map(function (array $range, string $label) use ($minutesByDaysAgo) {
            [$fromDaysAgo, $toDaysAgo] = $range;

            $totalMinutes = $minutesByDaysAgo
                ->filter(fn (int $minutes, int $daysAgo) => $daysAgo >= $fromDaysAgo && $daysAgo <= $toDaysAgo)
                ->sum();

            return [
                'label' => $label,
                'hours' => static::formatMinutes($totalMinutes),
                'average' => static::formatMinutes(intdiv($totalMinutes, 7)),
            ];
        })->values()->all();
    }

    private static function formatMinutes(int $minutes): string
    {
        return sprintf('%dh %dm', intdiv($minutes, 60), $minutes % 60);
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
        ];
    }
}
