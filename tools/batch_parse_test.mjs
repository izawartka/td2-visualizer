import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

//
//    [ TD2 BATCH PARSE TEST - NODE WORKER ]
//    by masuo
//    v1.0
//
//    Reads a JSON array of .sc file paths from stdin and writes a JSON array of
//    { file, log } objects to stdout, where log is the SceneryParserLog of that file.
//
//    Not to be run directly; this is a Node.js worker script for the batch_parse_test.py script.
//

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VITE_MODE = 'prod';
const ENTRY_ID = 'virtual:batch-parse-test-entry';
const RESOLVED_ENTRY_ID = `\0${ENTRY_ID}`;
const UNCAUGHT_ERROR_TYPE = 'uncaughtException';
const SILENCED_CONSOLE_METHODS = ['log', 'info', 'warn', 'debug'];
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

async function readStdin() {
    const chunks = [];
    for await (const chunk of process.stdin) chunks.push(chunk);
    return Buffer.concat(chunks).toString('utf8');
}

function silenceConsole() {
    for (const method of SILENCED_CONSOLE_METHODS) console[method] = () => {};
}

function createEntrySource() {
    return Object.entries(PARSER_MODULES)
        .map(([name, modulePath]) => {
            const importPath = JSON.stringify(path.join(PROJECT_ROOT, modulePath).replaceAll('\\', '/'));
            return `export { default as ${name} } from ${importPath};`;
        })
        .join('\n');
}

function parserEntryPlugin() {
    return {
        name: 'batch-parse-test-entry',
        resolveId: (id) => (id === ENTRY_ID ? RESOLVED_ENTRY_ID : null),
        load: (id) => (id === RESOLVED_ENTRY_ID ? createEntrySource() : null),
    };
}

async function bundleParserModules() {
    const output = await build({
        root: PROJECT_ROOT,
        mode: VITE_MODE,
        configFile: false,
        logLevel: 'silent',
        plugins: [parserEntryPlugin()],
        ssr: { noExternal: true },
        build: { ssr: true, write: false, minify: false, rolldownOptions: { input: ENTRY_ID } },
    });
    return [output].flat()[0].output[0].code;
}

async function importBundle(code) {
    return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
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

async function processFiles(files, modules) {
    const results = [];
    for (const file of files) results.push(await processFile(file, modules));
    return results;
}

async function main() {
    const args = parseArgs(process.argv.slice(2));
    const files = JSON.parse(await readStdin());

    const modules = await importBundle(await bundleParserModules());
    if (args.allWarnings) enableAllWarnings(modules.Constants);

    silenceConsole();
    process.stdout.write(JSON.stringify(await processFiles(files, modules)));
}

await main();
