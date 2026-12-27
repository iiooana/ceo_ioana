<?php

namespace App\Http\Middleware;

use App\Models\Diary;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     */
    protected $rootView = 'app';

    /**
     * Defines the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'timezone' => config('app.timezone'),
            'diaryStatus' => fn (): array => $this->diaryStatus(),
        ];
    }

    /**
     * @return array{last_date: ?string, days_since: ?int, today_id: ?int}
     */
    private function diaryStatus(): array
    {
        $lastDiary = Diary::orderBy('date', 'desc')->first();
        $todayDiary = $lastDiary?->date->isToday() ? $lastDiary : Diary::firstWhere('date', today());

        return [
            'last_date' => $lastDiary?->date->toDateString(),
            'days_since' => $lastDiary ? (int) $lastDiary->date->diffInDays(today()) : null,
            'today_id' => $todayDiary?->id,
        ];
    }
}
