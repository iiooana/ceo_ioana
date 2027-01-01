<?php

namespace App\Http\Controllers;

use App\Models\Activity;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class GraphController extends Controller
{
    private const DEFAULT_DAYS = 30;

    private const SESSION_KEY = 'graphs.range';

    public function index(Request $request): Response
    {
        [$from, $to] = $this->range($request);

        $days = Activity::dailyStats($from, $to);
        $routine = Activity::routineStats($from, $to);

        return Inertia::render('Graphs/Index', [
            'filters' => [
                'from' => $from->toDateString(),
                'to' => $to->toDateString(),
            ],
            'days' => $days,
            'summary' => $this->summary($days),
            'routine' => $routine,
            'routineSummary' => $this->routineSummary($routine),
        ]);
    }

    /**
     * @return array{0: Carbon, 1: Carbon}
     */
    private function range(Request $request): array
    {
        $filters = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
        ]);

        $storedFrom = $filters['from'] ?? $request->session()->get(self::SESSION_KEY.'.from');
        $storedTo = $filters['to'] ?? $request->session()->get(self::SESSION_KEY.'.to');

        $from = $storedFrom
            ? Carbon::parse($storedFrom)->startOfDay()
            : today()->subDays(self::DEFAULT_DAYS - 1);

        $to = $storedTo
            ? Carbon::parse($storedTo)->startOfDay()
            : today();

        [$from, $to] = $from->greaterThan($to) ? [$to, $from] : [$from, $to];

        $request->session()->put(self::SESSION_KEY, [
            'from' => $from->toDateString(),
            'to' => $to->toDateString(),
        ]);

        return [$from, $to];
    }

    /**
     * @param  list<array{date: string, label: string, weekday: string, hours: float, activities: int, rollingAverage: float, rollingTotal: float, rollingChange: ?float, swing: ?float, swingAgainst: ?string, swingAgainstHours: ?float}>  $days
     * @return array{totalHours: float, averageHours: float, totalActivities: int, averageActivities: float, busiestDay: ?array{label: string, hours: float}, averageTrend: ?float, biggestChange: ?array{label: string, change: float}}
     */
    private function summary(array $days): array
    {
        $days = collect($days);
        $dayCount = max($days->count(), 1);
        $busiestDay = $days->sortByDesc('hours')->first();

        $changes = $days->whereNotNull('rollingChange');
        $biggestChange = $changes->sortByDesc(fn (array $day) => abs($day['rollingChange']))->first();

        return [
            'totalHours' => round($days->sum('hours'), 2),
            'averageHours' => round($days->sum('hours') / $dayCount, 2),
            'totalActivities' => (int) $days->sum('activities'),
            'averageActivities' => round($days->sum('activities') / $dayCount, 2),
            'busiestDay' => $busiestDay && $busiestDay['hours'] > 0
                ? ['label' => $busiestDay['label'], 'hours' => $busiestDay['hours']]
                : null,
            'averageTrend' => $days->count() > 1
                ? round($days->last()['rollingAverage'] - $days->first()['rollingAverage'], 2)
                : null,
            'biggestChange' => $biggestChange && $biggestChange['rollingChange'] != 0.0
                ? ['label' => $biggestChange['label'], 'change' => $biggestChange['rollingChange']]
                : null,
        ];
    }

    private function routineSummary(array $routine): array
    {
        $logged = collect($routine)->whereNotNull('start')->values();

        if ($logged->isEmpty()) {
            return [
                'daysLogged' => 0,
                'averageStart' => null,
                'averageEnd' => null,
                'averageSpan' => null,
                'earliestStart' => null,
                'latestEnd' => null,
                'startShift' => null,
                'endShift' => null,
            ];
        }

        $half = max(1, (int) floor($logged->count() / 2));
        $earlier = $logged->take($half);
        $later = $logged->reverse()->take($half);

        $earliestStart = $logged->sortBy('start')->first();
        $latestEnd = $logged->sortByDesc('end')->first();

        return [
            'daysLogged' => $logged->count(),
            'averageStart' => round($logged->avg('start'), 2),
            'averageEnd' => round($logged->avg('end'), 2),
            'averageSpan' => round($logged->avg('hoursSpan'), 2),
            'earliestStart' => ['label' => $earliestStart['label'], 'hour' => $earliestStart['start']],
            'latestEnd' => ['label' => $latestEnd['label'], 'hour' => $latestEnd['end']],
            'startShift' => $logged->count() > 1 ? round($later->avg('start') - $earlier->avg('start'), 2) : null,
            'endShift' => $logged->count() > 1 ? round($later->avg('end') - $earlier->avg('end'), 2) : null,
        ];
    }
}
