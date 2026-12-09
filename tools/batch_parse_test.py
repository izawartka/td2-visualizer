import os
import sys
import json
import locale
import argparse
import subprocess
from collections import Counter, defaultdict

#
#    [ TD2 BATCH PARSE TEST ]
#    by masuo
#    v1.0
#
#    Parses all .sc files in a directory using the Node.js parser and summarizes warnings and errors.
#
#    Basic usage:
#    py tools/batch_parse_test.py <input_directory> --all-warnings --messages
#

NODE_WORKER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "batch_parse_test.mjs")
SCENERY_EXTENSION = ".sc"
LOG_LEVEL_LABELS = {"error": "ERROR", "warn": "WARN"}
LOG_LEVEL_ORDER = list(LOG_LEVEL_LABELS)

def eprint(*args, **kwargs):
    print(*args, file=sys.stderr, **kwargs)

def parse_args():
    parser = argparse.ArgumentParser(description="Parse all .sc files in a directory and summarize parser warnings and errors")
    parser.add_argument(
        "directory",
        help="Path to the directory to scan for .sc files"
    )
    parser.add_argument(
        "--all-warnings", "-a",
        action="store_true",
        help="Report all warning types, including the ones disabled in Constants.warnings"
    )
    parser.add_argument(
        "--messages", "-m",
        action="store_true",
        help="List every distinct message for each scenery"
    )
    parser.add_argument(
        "--node",
        default="node",
        help="Node.js executable (default: node)"
    )
    return parser.parse_args()

def list_scenery_files(directory):
    locale.setlocale(locale.LC_COLLATE, '')
    names = [
        name for name in os.listdir(directory)
        if name.endswith(SCENERY_EXTENSION) and os.path.isfile(os.path.join(directory, name))
    ]
    return [os.path.join(directory, name) for name in sorted(names, key=locale.strxfrm)]

def build_worker_command(node, all_warnings):
    command = [node, NODE_WORKER]
    if all_warnings:
        command.append("--all-warnings")
    return command

def run_worker(command, files):
    try:
        result = subprocess.run(command, input=json.dumps(files), capture_output=True, text=True, encoding="utf-8")
    except OSError as e:
        eprint(f"Error starting Node.js worker: {e}")
        sys.exit(1)
    if result.returncode != 0:
        eprint(f"Node.js worker failed with exit code {result.returncode}:\n{result.stderr}")
        sys.exit(1)
    return json.loads(result.stdout)

def group_log_entries(results):
    groups = defaultdict(lambda: defaultdict(Counter))
    for result in results:
        scenery = os.path.basename(result["file"])
        for entry in result["log"]:
            groups[(entry["logType"], entry["type"])][scenery][entry["message"]] += 1
    return groups

def count_messages(messages):
    return sum(messages.values())

def count_group(sceneries):
    return sum(count_messages(messages) for messages in sceneries.values())

def log_level_rank(level):
    return LOG_LEVEL_ORDER.index(level) if level in LOG_LEVEL_ORDER else len(LOG_LEVEL_ORDER)

def sort_groups(groups):
    return sorted(
        groups.items(),
        key=lambda item: (log_level_rank(item[0][0]), -count_group(item[1]), item[0][1])
    )

def sort_by_count(items, count_of):
    return sorted(items.items(), key=lambda item: (-count_of(item[1]), item[0]))

def most_common_message(sceneries):
    return sum(sceneries.values(), Counter()).most_common(1)[0][0]

def print_group_header(level, log_type, sceneries):
    label = LOG_LEVEL_LABELS.get(level, level.upper())
    print(f"[{label}] {log_type}: {count_group(sceneries)} in {len(sceneries)} sceneries")
    print(f"    Example: {most_common_message(sceneries)}")

def print_messages(messages):
    for message, count in sort_by_count(messages, lambda count: count):
        print(f"        {count}x {message}")

def print_group(level, log_type, sceneries, show_messages):
    print_group_header(level, log_type, sceneries)
    for scenery, messages in sort_by_count(sceneries, count_messages):
        print(f"    - {scenery}: {count_messages(messages)}")
        if show_messages:
            print_messages(messages)
    print()

def print_summary(results, groups):
    affected = sum(1 for result in results if result["log"])
    print(f"Parsed {len(results)} sceneries, {affected} with warnings or errors, {len(groups)} distinct types")

def print_report(results, groups, show_messages):
    for (level, log_type), sceneries in sort_groups(groups):
        print_group(level, log_type, sceneries, show_messages)
    print_summary(results, groups)

def configure_output_encoding():
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")

def main():
    configure_output_encoding()
    args = parse_args()
    if not os.path.isdir(args.directory):
        eprint(f"Error: '{args.directory}' is not a valid directory.")
        sys.exit(1)

    files = list_scenery_files(args.directory)
    if not files:
        eprint(f"No {SCENERY_EXTENSION} files found in '{args.directory}'.")
        sys.exit(1)

    eprint(f"Parsing {len(files)} sceneries...")
    results = run_worker(build_worker_command(args.node, args.all_warnings), files)
    print_report(results, group_log_entries(results), args.messages)

if __name__ == "__main__":
    main()
