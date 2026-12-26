import { Link, usePage } from '@inertiajs/react';

const tabs = [
    { name: 'Diary', href: '/diaries' },
    { name: 'Questions', href: '/diaries/questions' },
];

export default function DiaryTabs() {
    const { url } = usePage();
    const activeHref = url.startsWith('/diaries/questions') ? '/diaries/questions' : '/diaries';

    return (
        <div className="mt-4 border-b border-gray-200">
            <nav className="-mb-px flex gap-6">
                {tabs.map((tab) => (
                    <Link
                        key={tab.name}
                        href={tab.href}
                        className={`border-b-2 px-1 pb-3 text-sm font-medium ${
                            tab.href === activeHref
                                ? 'border-indigo-500 text-indigo-600'
                                : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                        }`}
                    >
                        {tab.name}
                    </Link>
                ))}
            </nav>
        </div>
    );
}
