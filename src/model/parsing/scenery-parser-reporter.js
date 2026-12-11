import SceneryParserLog from "./scenery-parser-log";
import SceneryProblems from "./scenery-problems";

export default class SceneryParserReporter {
    static warn(type, message, problemContext = {}) {
        SceneryParserLog.warn(type, message);
        SceneryProblems.add(type, problemContext);
    }
}
