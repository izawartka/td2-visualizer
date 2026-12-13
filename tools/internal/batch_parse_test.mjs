import { readFile } from 'node:fs/promises';
import { loadProjectModules, runWorker } from './worker_common.mjs';

//
//    [ TD2 BATCH PARSE TEST - NODE WORKER ]
//    by masuo
//    v1.1
//
//    Reads a JSON array of .sc file paths from stdin and writes one JSON line of
//    { file, log } per file to stdout, where log is the SceneryParserLog of that file.
//
//    Not to be run directly; this is a Node.js worker script for the batch_parse_test.py script.
//

const UNCAUGHT_ERROR_TYPE = 'uncaughtException';
const PARSER_MODULES = {
    SceneryParser: 'src/model/parsing/scenery-parser.js',
    SceneryParserLog: 'src/model/parsing/scenery-parser-log.js',
    Constants: 'src/helpers/constants.js',
};

function parseArgs(argv) {
    return {
        allWarnings: argv.includes('--all-warnings'),
    };
}

function enableAllWarnings(constants) {
    constants.warnings.all = true;
}

function toUncaughtErrorEntry(error) {
    return {
        logType: 'error',
        type: UNCAUGHT_ERROR_TYPE,
        message: String(error?.message ?? error),
    };
}

function parseScenery(text, { SceneryParser, SceneryParserLog }) {
    SceneryParserLog.clear();
    try {
        SceneryParser.fromText(text);
    } catch (error) {
        if (!SceneryParserLog.hasErrors) return [...SceneryParserLog.getLog(), toUncaughtErrorEntry(error)];
    }
    return SceneryParserLog.getLog();
}

async function processFile(file, modules) {
    const text = await readFile(file, 'utf8');
    return { file, log: parseScenery(text, modules) };
}

async function main() {
    const args = parseArgs(process.argv.slice(2));
    const modules = await loadProjectModules(PARSER_MODULES);
    if (args.allWarnings) enableAllWarnings(modules.Constants);

    await runWorker((file) => processFile(file, modules));
}

await main();
