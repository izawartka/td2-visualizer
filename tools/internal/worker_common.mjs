import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

//
//    [ TD2 TOOLS - WORKER COMMON - NODE ]
//    by masuo
//    v1.0
//
//    Bundles project modules with Vite for use in Node.js and runs worker scripts that read a JSON array
//    of items from stdin and write one JSON line with the result per item to stdout.
//
//    Not to be run directly; this is a module for the Node.js worker scripts.
//

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const VITE_MODE = 'prod';
const ENTRY_ID = 'virtual:project-modules-entry';
const RESOLVED_ENTRY_ID = `\0${ENTRY_ID}`;
const SILENCED_CONSOLE_METHODS = ['log', 'info', 'warn', 'debug'];

function createEntrySource(modules) {
    return Object.entries(modules)
        .map(([name, modulePath]) => {
            const importPath = JSON.stringify(path.join(PROJECT_ROOT, modulePath).replaceAll('\\', '/'));
            return `export { default as ${name} } from ${importPath};`;
        })
        .join('\n');
}

function projectModulesEntryPlugin(modules) {
    return {
        name: 'project-modules-entry',
        resolveId: (id) => (id === ENTRY_ID ? RESOLVED_ENTRY_ID : null),
        load: (id) => (id === RESOLVED_ENTRY_ID ? createEntrySource(modules) : null),
    };
}

async function bundleProjectModules(modules) {
    const output = await build({
        root: PROJECT_ROOT,
        mode: VITE_MODE,
        configFile: false,
        logLevel: 'silent',
        plugins: [projectModulesEntryPlugin(modules)],
        ssr: { noExternal: true },
        build: { ssr: true, write: false, minify: false, rolldownOptions: { input: ENTRY_ID } },
    });
    return [output].flat()[0].output[0].code;
}

export async function loadProjectModules(modules) {
    const code = await bundleProjectModules(modules);
    return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
}

async function readStdinJson() {
    const chunks = [];
    for await (const chunk of process.stdin) chunks.push(chunk);
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function silenceConsole() {
    for (const method of SILENCED_CONSOLE_METHODS) console[method] = () => {};
}

function writeResult(result) {
    process.stdout.write(`${JSON.stringify(result)}\n`);
}

export async function runWorker(processItem) {
    const items = await readStdinJson();
    silenceConsole();
    for (const item of items) writeResult(await processItem(item));
}
