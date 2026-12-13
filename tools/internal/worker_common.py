import os
import sys
import json
import locale
import subprocess

#
#    [ TD2 TOOLS - WORKER COMMON ]
#    by masuo
#    v1.0
#
#    Common functions of the scripts that run Node.js worker scripts.
#
#    Not to be run directly; this is a module for the other scripts.
#

def eprint(*args, **kwargs):
    print(*args, file=sys.stderr, **kwargs)

def configure_output_encoding():
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")

def list_files(directory, extension):
    locale.setlocale(locale.LC_COLLATE, '')
    names = [
        name for name in os.listdir(directory)
        if name.endswith(extension) and os.path.isfile(os.path.join(directory, name))
    ]
    return [os.path.join(directory, name) for name in sorted(names, key=locale.strxfrm)]

def run_node_worker(command, items):
    try:
        process = subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, encoding="utf-8")
    except OSError as e:
        eprint(f"Error starting Node.js worker: {e}")
        sys.exit(1)

    with process:
        write_items(process, items)
        for line in process.stdout:
            yield json.loads(line)

    if process.returncode != 0:
        eprint(f"Node.js worker failed with exit code {process.returncode}")
        sys.exit(1)

def write_items(process, items):
    try:
        process.stdin.write(json.dumps(items))
        process.stdin.close()
    except OSError:
        pass
