import SceneryParserReporter from "./scenery-parser-reporter";

export function checkSceneryContents(scenery) {
    if (scenery.signalBoxes.length === 0) {
        SceneryParserReporter.warn('noSignalBox', 'Scenery has no signal box');
    }
}
