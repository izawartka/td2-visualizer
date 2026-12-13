import SceneryParser, { SceneryEntryType } from './scenery-parser';

export default class SceneryLiteExporter {
    static toLiteText(scText) {
        const lines = SceneryParser.splitLines(scText);
        const routeEndingLines = SceneryLiteExporter._findRouteEndingLines(lines);
        const isLineKept = lines.map((line, index) => (
            routeEndingLines.has(index) || SceneryParser.isSignificantLine(line, index + 1)
        ));
        SceneryLiteExporter._dropEmptyMiscGroups(lines, isLineKept, routeEndingLines);

        return lines.map((line, index) => (isLineKept[index] ? line : '')).join('\n');
    }

    static _findRouteEndingLines(lines) {
        const routeEndingLines = new Set();
        let isRouteOpen = false;

        lines.forEach((line, index) => {
            if (!line) return;

            if (isRouteOpen) {
                if (SceneryParser.isRouteEntry(line)) {
                    isRouteOpen = !SceneryParser.isRouteEnd(line);
                    return;
                }
                routeEndingLines.add(index);
            }

            isRouteOpen = SceneryParser.getEntryType(line) === SceneryEntryType.ROUTE;
        });

        return routeEndingLines;
    }

    static _dropEmptyMiscGroups(lines, isLineKept, requiredLines) {
        const openGroups = [];

        lines.forEach((line, index) => {
            if (!isLineKept[index]) return;

            const type = SceneryParser.getEntryType(line);
            if (type === SceneryEntryType.MISC_GROUP) {
                openGroups.push({ index, isRequired: requiredLines.has(index) });
            } else if (type === SceneryEntryType.MISC_GROUP_END && openGroups.length > 0) {
                SceneryLiteExporter._closeGroup(openGroups, index, isLineKept);
            } else {
                SceneryLiteExporter._markRequired(openGroups);
            }
        });
    }

    static _closeGroup(openGroups, endIndex, isLineKept) {
        const group = openGroups.pop();
        if (group.isRequired) {
            SceneryLiteExporter._markRequired(openGroups);
            return;
        }

        isLineKept[group.index] = false;
        isLineKept[endIndex] = false;
    }

    static _markRequired(openGroups) {
        const innermostGroup = openGroups.at(-1);
        if (innermostGroup) innermostGroup.isRequired = true;
    }
}
