import { Link } from '@inertiajs/react';

function sinceLabel(daysSince) {
    if (daysSince === null) {
        return 'never written';
    }

    if (daysSince <= 1) {
        return 'yesterday';
    }

    return `${daysSince} days ago`;
}

export default function DiaryStat({ diary }) {
    if (!diary) {
        return null;
    }

    const hasToday = Boolean(diary.today_id);

    return (
        <Link
            href={hasToday ? `/diaries/${diary.today_id}` : '/diaries'}
            title={diary.last_date ? `Last entry ${diary.last_date}` : 'No entries yet'}
            className={`flex h-9 items-center gap-2 rounded-full px-3 text-sm font-medium ring-1 ring-inset ${
                hasToday
                    ? 'bg-white text-gray-600 ring-gray-200 hover:bg-gray-50 hover:text-gray-900'
                    : 'bg-amber-100 text-amber-900 ring-amber-300 hover:bg-amber-200'
            }`}
        >
            <span className="relative flex h-2 w-2 shrink-0">
                {!hasToday && (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-500 opacity-75" />
                )}
                <span className={`relative inline-flex h-2 w-2 rounded-full ${hasToday ? 'bg-emerald-500' : 'bg-amber-600'}`} />
            </span>

            {hasToday ? "Today's diary" : 'No diary today'}

            {!hasToday && (
                <span className="border-l border-amber-400/60 pl-2 text-xs font-normal text-amber-800/80">
                    {sinceLabel(diary.days_since)}
                </span>
            )}
        </Link>
    );
}
