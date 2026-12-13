import { readFile, writeFile } from 'node:fs/promises';
import { loadProjectModules, runWorker } from './worker_common.mjs';
import { snapshotGraph } from './graph_snapshot.mjs';

//
//    [ TD2 SCENERY LITE EXPORTER - NODE WORKER ]
//    by masuo
//    v1.0
//
//    Reads a JSON array of { input, output } .sc file path pairs from stdin, exports each input file
//    to a lite scenery file at the output path and writes one JSON line with the result per file to stdout.
//    A lite file is written only if it is parsed the same as its source file.
//
//    Not to be run directly; this is a Node.js worker script for the lite_export.py script.
//

const EXPORT_MODULES = {
    SceneryParser: 'src/model/parsing/scenery-parser.js',
    SceneryParserLog: 'src/model/parsing/scenery-parser-log.js',
    SceneryLiteExporter: 'src/model/parsing/scenery-lite-exporter.js',
};
const MISMATCH_CONTEXT_LENGTH = 120;

function countNonEmptyLines(text, { SceneryParser }) {
    return SceneryParser.splitLines(text).filter(Boolean).length;
}

function snapshotParseResult(text, { SceneryParser, SceneryParserLog }) {
    SceneryParserLog.clear();
    const scenery = SceneryParser.fromText(text);
    return snapshotGraph({ scenery, log: SceneryParserLog.getLog() });
}

function findMismatchIndex(expected, actual) {
    const length = Math.min(expected.length, actual.length);
    for (let index = 0; index < length; index++) {
        if (expected[index] !== actual[index]) return index;
    }
    return length;
}

function verifyLiteScenery(sourceText, liteText, modules) {
    const expected = snapshotParseResult(sourceText, modules);
    const actual = snapshotParseResult(liteText, modules);
    if (expected === actual) return;

    const mismatchIndex = findMismatchIndex(expected, actual);
    const context = (snapshot) => snapshot.slice(mismatchIndex, mismatchIndex + MISMATCH_CONTEXT_LENGTH);
    throw new Error(`Lite scenery is parsed differently than the source scenery: expected "${context(expected)}", got "${context(actual)}"`);
}

async function exportScenery({ input, output }, modules) {
    try {
        const sourceText = await readFile(input, 'utf8');
        const liteText = modules.SceneryLiteExporter.toLiteText(sourceText);
        verifyLiteScenery(sourceText, liteText, modules);
        await writeFile(output, liteText, 'utf8');

        return {
            input,
            output,
            success: true,
            sourceLines: countNonEmptyLines(sourceText, modules),
            liteLines: countNonEmptyLines(liteText, modules),
            sourceBytes: Buffer.byteLength(sourceText),
            liteBytes: Buffer.byteLength(liteText),
        };
    } catch (error) {
        return { input, output, success: false, error: String(error?.message ?? error) };
    }
}

async function main() {
    const modules = await loadProjectModules(EXPORT_MODULES);
    await runWorker((job) => exportScenery(job, modules));
}

await main();
