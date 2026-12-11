import { ProblemCategory, ProblemPriority } from "../../../model/problems/problem-enums";

function groupByOrderedKeys(items, orderedKeys, getKey) {
    return orderedKeys
        .map((key) => ({ key, items: items.filter((item) => getKey(item) === key) }))
        .filter((group) => group.items.length > 0);
}

export function groupProblems(problems) {
    return groupByOrderedKeys(problems, Object.values(ProblemPriority), (problem) => problem.priority)
        .map(({ key: priority, items: priorityProblems }) => ({
            priority,
            problemCount: priorityProblems.length,
            categories: groupByOrderedKeys(priorityProblems, Object.values(ProblemCategory), (problem) => problem.category)
                .map(({ key: category, items: categoryProblems }) => ({ category, problems: categoryProblems })),
        }));
}
