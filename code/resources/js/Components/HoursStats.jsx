function HoursStat({ label, hours, average }) {
    return (
        <div className="w-44 rounded-md border border-gray-200 bg-white px-3 py-2">
            <p className="text-xs font-medium text-gray-500">{label}</p>
            <p className="text-lg font-semibold text-blue-800">
                {average} <span className="text-xs font-medium text-gray-500">/ day</span>
            </p>
            <p className="text-xs text-gray-600">
                Total <span className="font-semibold text-gray-900">{hours}</span>
            </p>
        </div>
    );
}

export default function HoursStats({ stats, className = '', children }) {
    return (
        <div className={`flex flex-wrap gap-3 ${className}`}>
            {children}
            {stats.map((stat) => (
                <HoursStat key={stat.label} label={stat.label} hours={stat.hours} average={stat.average} />
            ))}
        </div>
    );
}
