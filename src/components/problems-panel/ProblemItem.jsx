import { useState } from "react";
import ProblemDetailsTable from "./ProblemDetailsTable";
import ProblemsConsts from "./ProblemsConsts";

export default function ProblemItem({ problem }) {
    const [isExpanded, setIsExpanded] = useState(false);
    const isExpandable = problem.hasDetails();

    const onHeaderClick = () => {
        setIsExpanded(wasExpanded => !wasExpanded);
    };

    const headerContent = (
        <>
            <span className="problem-item-title">{problem.title}</span>
            {problem.line !== null && <span className="problem-item-line" title={ProblemsConsts.lineLabel}>L{problem.line}</span>}
        </>
    );

    return (
        <li className={getItemClassName(isExpandable, isExpanded)}>
            {isExpandable ? (
                <button className="problem-item-header" onClick={onHeaderClick} aria-expanded={isExpanded}>
                    {headerContent}
                </button>
            ) : (
                <div className="problem-item-header">{headerContent}</div>
            )}
            {isExpanded && <ProblemDetailsTable problem={problem} />}
        </li>
    );
}

function getItemClassName(isExpandable, isExpanded) {
    if (!isExpandable) return 'problem-item';
    return isExpanded ? 'problem-item expandable expanded' : 'problem-item expandable';
}
