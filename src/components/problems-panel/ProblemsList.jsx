import { useMemo } from "react";
import ProblemItem from "./ProblemItem";
import ProblemsConsts from "./ProblemsConsts";
import { groupProblems } from "./utils/groupProblems";

export default function ProblemsList({ problems }) {
    const priorityGroups = useMemo(() => groupProblems(problems), [problems]);

    if (priorityGroups.length === 0) {
        return <div className="problems-list-empty">No problems found.</div>;
    }

    return (
        <div className="problems-list">
            {priorityGroups.map((group) => <ProblemPriorityGroup group={group} key={group.priority} />)}
        </div>
    );
}

function ProblemPriorityGroup({ group }) {
    const { priority, problemCount, categories } = group;

    return (
        <div className={`problems-priority-group ${priority}`}>
            <h4>{ProblemsConsts.priorities[priority]} ({problemCount})</h4>
            {categories.map((categoryGroup) => <ProblemCategoryGroup group={categoryGroup} key={categoryGroup.category} />)}
        </div>
    );
}

function ProblemCategoryGroup({ group }) {
    const { category, problems } = group;

    return (
        <div className="problems-category-group">
            <h5>{ProblemsConsts.categories[category]} ({problems.length})</h5>
            <ul>
                {problems.map((problem) => <ProblemItem problem={problem} key={problem.id} />)}
            </ul>
        </div>
    );
}
