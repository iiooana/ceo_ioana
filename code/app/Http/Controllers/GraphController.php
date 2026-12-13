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

        return Inertia::render('Graphs/Index', [
            'filters' => [
                'from' => $from->toDateString(),
                'to' => $to->toDateString(),
            ],
            'days' => $days,
            'summary' => $this->summary($days),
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
     * @param  list<array{date: string, label: string, hours: float, activities: int, rollingAverage: float}>  $days
     * @return array{totalHours: float, averageHours: float, totalActivities: int, averageActivities: float, busiestDay: ?array{label: string, hours: float}}
     */
    private function summary(array $days): array
    {
        $days = collect($days);
        $dayCount = max($days->count(), 1);
        $busiestDay = $days->sortByDesc('hours')->first();

        return [
            'totalHours' => round($days->sum('hours'), 2),
            'averageHours' => round($days->sum('hours') / $dayCount, 2),
            'totalActivities' => (int) $days->sum('activities'),
            'averageActivities' => round($days->sum('activities') / $dayCount, 2),
            'busiestDay' => $busiestDay && $busiestDay['hours'] > 0
                ? ['label' => $busiestDay['label'], 'hours' => $busiestDay['hours']]
                : null,
        ];
    }
}
