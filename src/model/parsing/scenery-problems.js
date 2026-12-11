import DefinedProblems from "../defs/defined-problems";
import Problem from "../problems/problem";

const emptyContext = { line: null, location: null, details: {} };

function isValidLocation(location) {
    return !!location && Number.isFinite(location.x) && Number.isFinite(location.z);
}

export default class SceneryProblems {
    static _problems = [];
    static _contextStack = [];

    static clear() {
        SceneryProblems._problems = [];
        SceneryProblems._contextStack = [];
    }

    static withContext(context, callback) {
        SceneryProblems._contextStack.push(context);
        try {
            return callback();
        } finally {
            SceneryProblems._contextStack.pop();
        }
    }

    static add(type, context = {}) {
        const definition = DefinedProblems[type];
        if (!definition) throw new Error(`[SceneryProblems] Undefined problem type: ${type}`);

        const id = SceneryProblems._problems.length + 1;
        const resolvedContext = SceneryProblems._resolveContext(context);
        SceneryProblems._problems.push(new Problem(id, type, definition, resolvedContext));
    }

    static getAll() {
        return [...SceneryProblems._problems];
    }

    static _resolveContext(context) {
        return [...SceneryProblems._contextStack, context].reduce((resolved, { line, location, details }) => ({
            line: line ?? resolved.line,
            location: isValidLocation(location) ? location : resolved.location,
            details: { ...resolved.details, ...details },
        }), emptyContext);
    }
}
