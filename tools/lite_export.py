import os
import sys
import argparse

from internal.worker_common import configure_output_encoding, eprint, list_files, run_node_worker

#
#    [ TD2 SCENERY LITE EXPORTER ]
#    by masuo
#    v1.0
#
#    Exports .sc files from a directory to their "lite" versions (.lite.sc) using the Node.js parser.
#    Lines unused by the visualizer are replaced with empty lines, so the line numbers stay the same
#    as in the source files. Every lite file is verified to be parsed the same as its source file.
#
#    Basic usage:
#    py tools/lite_export.py <input_directory> <output_directory>
#

NODE_WORKER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "internal", "lite_export.mjs")
SOURCE_EXTENSION = ".sc"
LITE_EXTENSION = ".lite.sc"
BYTES_PER_MEGABYTE = 1024 * 1024

def parse_args():
    parser = argparse.ArgumentParser(
        description="Export .sc files to .lite.sc files that keep only the lines used by the visualizer, "
                    "preserving line numbers, and verify that they are parsed the same as the source files"
    )
    parser.add_argument(
        "input",
        help="Path to the directory with source .sc files"
    )
    parser.add_argument(
        "output",
        help="Path to the directory to save .lite.sc files to"
    )
    parser.add_argument(
        "--force", "-f",
        action="store_true",
        help="Overwrite files without confirmation if the output directory is not empty"
    )
    parser.add_argument(
        "--node",
        default="node",
        help="Node.js executable (default: node)"
    )
    return parser.parse_args()

def list_source_files(directory):
    return [path for path in list_files(directory, SOURCE_EXTENSION) if not path.endswith(LITE_EXTENSION)]

def get_lite_path(output_directory, source_path):
    name = os.path.splitext(os.path.basename(source_path))[0]
    return os.path.join(output_directory, name + LITE_EXTENSION)

def confirm_overwrite(directory):
    answer = input(f"Output directory '{directory}' is not empty. Overwrite? (y/N): ").strip().lower()
    return answer == "y"

def prepare_output_directory(directory, force):
    if os.path.isdir(directory) and os.listdir(directory) and not force and not confirm_overwrite(directory):
        print("Aborted.")
        sys.exit(0)
    os.makedirs(directory, exist_ok=True)

def format_megabytes(size):
    return f"{size / BYTES_PER_MEGABYTE:.2f} MB"

def print_result(result):
    name = os.path.basename(result["input"])
    if not result["success"]:
        eprint(f"[FAILED] {name}: {result['error']}")
        return
    print(
        f"{name}: {result['liteLines']}/{result['sourceLines']} lines, "
        f"{format_megabytes(result['sourceBytes'])} -> {format_megabytes(result['liteBytes'])}"
    )

def export_sceneries(node, jobs):
    exported = failed = 0
    for result in run_node_worker([node, NODE_WORKER], jobs):
        print_result(result)
        if result["success"]:
            exported += 1
        else:
            failed += 1
    return exported, failed

def main():
    configure_output_encoding()
    args = parse_args()
    if not os.path.isdir(args.input):
        eprint(f"Error: '{args.input}' is not a valid directory.")
        sys.exit(1)

    files = list_source_files(args.input)
    if not files:
        eprint(f"No {SOURCE_EXTENSION} files found in '{args.input}'.")
        sys.exit(1)

    prepare_output_directory(args.output, args.force)
    jobs = [{"input": path, "output": get_lite_path(args.output, path)} for path in files]

    eprint(f"Exporting {len(jobs)} sceneries...")
    exported, failed = export_sceneries(args.node, jobs)
    print(f"Exported {exported} sceneries, {failed} failed")
    if failed:
        sys.exit(1)

if __name__ == "__main__":
    main()
