
const DomainBlock = ({ domain, proteinLength }) => {
    const { domain: name, start, end, e_value } = domain;

    const left = (start / proteinLength) * 100;
    const width = ((end - start) / proteinLength) * 100;

    const getColor = (name) => {
        if (name.includes('Ku_N')) return 'bg-teal-600 border-teal-700';
        if (name.includes('Ku_C')) return 'bg-rose-600 border-rose-700';
        if (name.includes('Ku')) return 'bg-amber-600 border-amber-700';
        if (name.includes('SAP')) return 'bg-emerald-600 border-emerald-700';
        if (name.includes('bind')) return 'bg-indigo-600 border-indigo-700';
        return 'bg-secondary border-gray-500';
    };

    return (
        <div
            className={`absolute top-0 bottom-0 border-l-2 text-[9px] flex items-center justify-center text-white whitespace-nowrap cursor-default group/domain ${getColor(name)}`}
            style={{ left: `${left}%`, width: `${width}%` }}
        >
            <span className="px-1 opacity-90 truncate">{name}</span>

            {/* Tooltip */}
            <div className="invisible group-hover/domain:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-2 p-2 bg-primary text-white text-[10px] rounded shadow-xl z-50 min-w-[120px] pointer-events-none">
                <div className="font-bold border-b border-white/20 mb-1 pb-1">{name}</div>
                <div>Range: {start} - {end}</div>
                <div>E-value: {e_value.toExponential(2)}</div>
                <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-primary" />
            </div>
        </div>
    );
};

export default DomainBlock;
