import { Link, usePage } from '@inertiajs/react';

const tabs = [
    { name: 'Diary', href: '/diaries' },
    { name: 'Questions', href: '/diaries/questions' },
];

export default function DiaryTabs({ counts = {} }) {
    const { url } = usePage();
    const activeHref = url.startsWith('/diaries/questions') ? '/diaries/questions' : '/diaries';

    return (
        <nav className="mt-4 inline-flex gap-1 rounded-lg bg-gray-100 p-1">
            {tabs.map((tab) => {
                const isActive = tab.href === activeHref;
                const count = counts[tab.href];

                return (
                    <Link
                        key={tab.name}
                        href={tab.href}
                        aria-current={isActive ? 'page' : undefined}
                        className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium ${
                            isActive
                                ? 'bg-white text-gray-900 shadow-sm ring-1 ring-gray-200'
                                : 'text-gray-500 hover:text-gray-900'
                        }`}
                    >
                        {tab.name}
                        {count !== undefined && (
                            <span className={`rounded-full px-1.5 py-0.5 text-xs font-semibold ${
                                isActive ? 'bg-indigo-50 text-indigo-700' : 'bg-gray-200 text-gray-600'
                            }`}>
                                {count}
                            </span>
                        )}
                    </Link>
                );
            })}
        </nav>
    );
}
