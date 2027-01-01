<?php

namespace App\Models;

use Carbon\CarbonInterface;
use Carbon\CarbonPeriod;
use Database\Factories\ActivityFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Collection;

#[Fillable(['goal_id', 'title', 'description', 'starts_at', 'ends_at'])]
class Activity extends Model
{
    /** @use HasFactory<ActivityFactory> */
    use HasFactory;

    public function goal(): BelongsTo
    {
        return $this->belongsTo(Goal::class);
    }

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

    /**
     * @return list<array{date: string, label: string, hours: float, activities: int, rollingAverage: float, rollingTotal: float, rollingChange: ?float, swing: ?float, swingAgainst: ?string, swingAgainstHours: ?float}>
     */
    public static function dailyStats(CarbonInterface $from, CarbonInterface $to): array
    {
        $rollingWindow = 7;
        $leadIn = $from->copy()->subDays($rollingWindow)->startOfDay();

        $minutesByDate = static::whereBetween('starts_at', [$leadIn, $to->copy()->endOfDay()])
            ->whereNotNull(['starts_at', 'ends_at'])
            ->get()
            ->groupBy(fn (Activity $activity) => $activity->starts_at->toDateString());

        $series = collect(CarbonPeriod::create($leadIn, $to->copy()->startOfDay()))
            ->map(function (CarbonInterface $date) use ($minutesByDate) {
                /** @var Collection<int, Activity> $dayActivities */
                $dayActivities = $minutesByDate->get($date->toDateString(), collect());

                return [
                    'date' => $date->toDateString(),
                    'label' => $date->format('M j'),
                    'weekday' => $date->format('D'),
                    'minutes' => $dayActivities->sum(
                        fn (Activity $activity) => (int) $activity->starts_at->diffInMinutes($activity->ends_at)
                    ),
                    'activities' => $dayActivities->count(),
                ];
            })
            ->values();

        $rolling = $series->map(function (array $day, int $index) use ($series, $rollingWindow) {
            $window = $series->slice(max(0, $index - $rollingWindow + 1), min($index + 1, $rollingWindow));

            return [
                'average' => round($window->avg('minutes') / 60, 2),
                'total' => round($window->sum('minutes') / 60, 2),
            ];
        });

        return $series
            ->map(function (array $day, int $index) use ($series, $rolling, $rollingWindow) {
                $previous = $rolling->get($index - 1);
                $replaced = $series->get($index - $rollingWindow);

                return [
                    'date' => $day['date'],
                    'label' => $day['label'],
                    'weekday' => $day['weekday'],
                    'hours' => round($day['minutes'] / 60, 2),
                    'activities' => $day['activities'],
                    'rollingAverage' => $rolling->get($index)['average'],
                    'rollingTotal' => $rolling->get($index)['total'],
                    'rollingChange' => $previous === null
                        ? null
                        : round($rolling->get($index)['average'] - $previous['average'], 2),
                    'swing' => $replaced === null
                        ? null
                        : round(($day['minutes'] - $replaced['minutes']) / 60, 2),
                    'swingAgainst' => $replaced['label'] ?? null,
                    'swingAgainstHours' => $replaced === null ? null : round($replaced['minutes'] / 60, 2),
                ];
            })
            ->slice($rollingWindow)
            ->values()
            ->all();
    }

    public static function routineStats(CarbonInterface $from, CarbonInterface $to): array
    {
        $rollingWindow = 7;
        $leadIn = $from->copy()->subDays($rollingWindow - 1)->startOfDay();

        $activitiesByDate = static::whereBetween('starts_at', [$leadIn, $to->copy()->endOfDay()])
            ->whereNotNull(['starts_at', 'ends_at'])
            ->get()
            ->groupBy(fn (Activity $activity) => $activity->starts_at->toDateString());

        $series = collect(CarbonPeriod::create($leadIn, $to->copy()->startOfDay()))
            ->map(function (CarbonInterface $date) use ($activitiesByDate) {
                $dayActivities = $activitiesByDate->get($date->toDateString(), collect());
                $midnight = $date->copy()->startOfDay();

                return [
                    'date' => $date->toDateString(),
                    'label' => $date->format('M j'),
                    'weekday' => $date->format('D'),
                    'start' => $dayActivities->isEmpty() ? null : round($dayActivities->min(
                        fn (Activity $activity) => $midnight->diffInMinutes($activity->starts_at)
                    ) / 60, 2),
                    'end' => $dayActivities->isEmpty() ? null : round($dayActivities->max(
                        fn (Activity $activity) => $midnight->diffInMinutes($activity->ends_at)
                    ) / 60, 2),
                ];
            })
            ->values();

        return $series
            ->map(function (array $day, int $index) use ($series, $rollingWindow) {
                $window = $series
                    ->slice(max(0, $index - $rollingWindow + 1), min($index + 1, $rollingWindow))
                    ->whereNotNull('start');

                return [
                    ...$day,
                    'span' => $day['start'] === null ? null : [$day['start'], $day['end']],
                    'hoursSpan' => $day['start'] === null ? null : round($day['end'] - $day['start'], 2),
                    'startAverage' => $window->isEmpty() ? null : round($window->avg('start'), 2),
                    'endAverage' => $window->isEmpty() ? null : round($window->avg('end'), 2),
                ];
            })
            ->slice($rollingWindow - 1)
            ->values()
            ->all();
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
            'goal_id' => 'integer',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
        ];
    }
}
