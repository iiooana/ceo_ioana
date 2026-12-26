import { Link } from '@inertiajs/react';

function sinceLabel(daysSince) {
    if (daysSince === null) {
        return 'Never';
    }

    if (daysSince === 0) {
        return 'Today';
    }

    return `${daysSince}d ago`;
}

export default function DiaryStat({ diary }) {
    return (
        <div className="w-44 rounded-md border border-gray-200 bg-white px-3 py-2">
            <p className="text-xs font-medium text-gray-500">Last diary</p>
            <p className="text-lg font-semibold text-blue-800">{sinceLabel(diary.days_since)}</p>
            <p className="text-xs text-gray-600">
                {diary.last_date ? diary.last_date : 'No entries yet'}
            </p>
            <Link
                href={diary.today_id ? `/diaries/${diary.today_id}` : '/diaries'}
                className="mt-1 inline-block text-xs font-medium text-indigo-600 hover:text-indigo-500"
            >
                {diary.today_id ? "Open today's entry" : 'New diary'}
            </Link>
        </div>
    );
}
