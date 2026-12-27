import { Link } from '@inertiajs/react';

export default function Pagination({ paginator }) {
    if (paginator.last_page <= 1) {
        return null;
    }

    const lastIndex = paginator.links.length - 1;

    function label(link, index) {
        if (index === 0) {
            return '‹';
        }

        return index === lastIndex ? '›' : link.label;
    }

    return (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <p>
                Showing <span className="font-medium text-gray-700">{paginator.from}–{paginator.to}</span>
                {' of '}
                <span className="font-medium text-gray-700">{paginator.total}</span>
            </p>

            <nav className="flex flex-wrap items-center gap-1">
                {paginator.links.map((link, index) => (
                    link.url === null ? (
                        <span key={index} className="px-2 py-1.5 text-sm text-gray-300">{label(link, index)}</span>
                    ) : (
                        <Link key={index} href={link.url} preserveScroll preserveState
                              aria-current={link.active ? 'page' : undefined}
                              className={`min-w-9 rounded-md px-3 py-1.5 text-center text-sm font-medium ${
                                  link.active
                                      ? 'bg-indigo-600 text-white'
                                      : 'text-gray-600 ring-1 ring-inset ring-gray-200 hover:bg-gray-50 hover:text-gray-900'
                              }`}>
                            {label(link, index)}
                        </Link>
                    )
                ))}
            </nav>
        </div>
    );
}
