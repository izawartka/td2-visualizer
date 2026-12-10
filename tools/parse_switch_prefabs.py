import argparse
import itertools
import json
import os
import re
import sys
import traceback
from pathlib import Path

import numpy as np
import yaml
from scipy.spatial.transform import Rotation

#
#    [ TD2 TRACK STRUCTURE PREFAB PARSER ]
#    by dkgl & masuo
#    v2.0
#
#    Parses Unity switch (track structure) prefabs (.prefab) exported from TD2 and generates the switch definition files
#    defined-switches.js (old switches) and defined-switches-v2.js (switches based on NormalSwitchV2026, e.g. RzV2).
#    The assets can be exported using https://github.com/AssetRipper/AssetRipper in the "Export Unity Project" mode.
#    Pass the path to the "(...)/ExportedProject/Assets/Resources/track structures" directory as a command line argument to this script.
#
#    Basic usage:
#    py tools/parse_switch_prefabs.py <input_path> [-o <output_directory>]
#

YAML_LOADER = getattr(yaml, "CSafeLoader", yaml.SafeLoader)

START = "<START>"
END = "<END>"
INTERNAL = "<INTERNAL>"
EXTERNAL = "<EXTERNAL>"
TRACK_ENDS = [START, END]

DECLARED_LINK_MAX_GAP = 0.5
PATH_LINK_MAX_GAP = 0.01
FACING_ENDS_MAX_DOT = -0.9
SHARED_START_MAX_DISTANCE = 1e-4

OUTPUT_FILE_NAMES = {
    False: "defined-switches.js",
    True: "defined-switches-v2.js",
}

OUTPUT_FILE_HEADERS = {
    False: """import Quaternion from "../quaternion";
import Vector3 from "../vector3";
import {TrackConnectionEnd} from "../track-connection";

const { START, END } = TrackConnectionEnd;
const INTERNAL = Symbol('SwitchTrackConnectionType.INTERNAL');
const EXTERNAL = Symbol('SwitchTrackConnectionType.EXTERNAL');
export const SwitchTrackConnectionType = { INTERNAL, EXTERNAL };

export const DefinedSwitches = {
""",
    True: """import Quaternion from "../quaternion";
import Vector3 from "../vector3";
import {TrackConnectionEnd} from "../track-connection";
import {SwitchTrackConnectionType} from "./defined-switches";

const { START, END } = TrackConnectionEnd;
const { INTERNAL, EXTERNAL } = SwitchTrackConnectionType;

export const DefinedSwitchesV2 = {
""",
}

args = None


def eprint(*args, **kwargs):
    print(*args, file=sys.stderr, **kwargs)


def parse_prefab(file, prefab_name):
    root = parse_prefab_components(file)
    warn_about_root_placement(root, prefab_name)
    track_structure, switch_shape = find_switch_components(root)
    if track_structure is None:
        return None

    tracks = [parse_track(track, data_index) for data_index, track in enumerate(track_structure["tracks"])]
    track_paths = get_track_paths(switch_shape)
    add_connections(tracks, track_paths, prefab_name)
    is_v2 = switch_shape is not None and "serializeName" in switch_shape
    if is_v2:
        add_slope_profiles(tracks)

    return {
        "name": prefab_name,
        "is_v2": is_v2,
        "tracks": tracks,
        "isolation_label_pos": get_isolation_label_pos(prefab_name),
    }


prefab_header_pattern = re.compile(r"^--- !u!(\d+) &(\d+)$")


def parse_prefab_components(file):
    component_list = []
    component_map = {}
    current_yaml = ""
    component_type = None
    component_id = None

    for line in file:
        match = prefab_header_pattern.match(line)
        if match:
            if component_type is not None:
                component = parse_prefab_component(current_yaml, component_type, component_id)
                if component is not None:
                    component_list.append(component)
                    component_map[component_id] = component
            current_yaml = ""
            component_type = match.group(1)
            component_id = match.group(2)
        else:
            current_yaml += line

    if component_type is not None:
        component = parse_prefab_component(current_yaml, component_type, component_id)
        if component is not None:
            component_list.append(component)
            component_map[component_id] = component

    for component in component_list:
        if not isinstance(component, dict):
            continue
        for value in component.values():
            if "m_GameObject" not in value:
                continue
            component_map[str(value["m_GameObject"]["fileID"])]["__children"].append(component)

    visited_ids = set()
    for component in component_list:
        resolve_references(component, component_map, visited_ids)

    return component_list[0]


def parse_prefab_component(component_yaml, component_type, component_id):
    loaded = yaml.load(component_yaml, YAML_LOADER)
    loaded["__component_id"] = component_id
    loaded["__component_type"] = component_type
    loaded["__children"] = []
    return loaded


def resolve_references(value, component_map, visited_ids):
    if id(value) in visited_ids:
        return
    visited_ids.add(id(value))
    if isinstance(value, dict):
        keys = value.keys()
    elif isinstance(value, list):
        keys = range(len(value))
    else:
        return
    for key in keys:
        if isinstance(value[key], dict) and "fileID" in value[key]:
            file_id = str(value[key]["fileID"])
            if file_id in component_map:
                component = component_map[file_id]
                value[key] = component

        resolve_references(value[key], component_map, visited_ids)


def warn_about_root_placement(root_game_object, prefab_name):
    for entry in root_game_object["GameObject"]["m_Component"]:
        transform = entry.get("component", {}).get("Transform")
        if transform is None:
            continue
        position = [transform["m_LocalPosition"][key] for key in ["x", "y", "z"]]
        rotation = Rotation.from_quat([transform["m_LocalRotation"][key] for key in ["x", "y", "z", "w"]])
        if any(position) or rotation.magnitude() > 1e-9:
            eprint(f"Warning: ignoring the root placement of prefab {prefab_name}: position {position}, rotation {rotation.as_quat().tolist()}")


def find_switch_components(root_game_object):
    track_structure = None
    switch_shape = None
    for entry in root_game_object["GameObject"]["m_Component"]:
        mono = entry.get("component", {}).get("MonoBehaviour")
        if mono is None:
            continue
        if "tracks" in mono and "namedSwitch" in mono:
            track_structure = mono
        if "trackPath1" in mono:
            switch_shape = mono
    return track_structure, switch_shape


def get_track_paths(switch_shape):
    if switch_shape is None:
        return []
    path_numbers = sorted(int(match.group(1)) for key in switch_shape if (match := re.fullmatch(r"trackPath(\d+)", key)))
    return [[track["__component_id"] for track in switch_shape[f"trackPath{number}"]] for number in path_numbers]


def parse_track(track, data_index):
    mono = track["MonoBehaviour"]
    track_shape = None
    track_transform = None

    for child in mono["m_GameObject"]["GameObject"]["m_Component"]:
        if "component" not in child:
            continue
        child = child["component"]
        maybe_track_shape = try_parse_track_shape(child)
        if maybe_track_shape is not None:
            track_shape = maybe_track_shape
        maybe_track_transform = try_parse_track_transform(child)
        if maybe_track_transform is not None:
            track_transform = maybe_track_transform

    if track_transform["negate_radius"]:
        track_shape["radius"] = -track_shape["radius"]

    return {
        "component_id": track["__component_id"],
        "data_index": data_index,
        "shape": track_shape,
        "position": track_transform["position"],
        "rotation": track_transform["rotation"],
        "speed_limit": mono["switchSpeedLimit"],
        "declared_links": {
            START: get_linked_track_id(mono["prevTrack"]),
            END: get_linked_track_id(mono["nextTrack"]),
        },
        "ends": calculate_track_ends(track_shape, track_transform),
        "connections": [],
    }


def get_linked_track_id(field):
    return field.get("__component_id")


def try_parse_track_shape(component):
    if "MonoBehaviour" not in component:
        return None
    mono = component["MonoBehaviour"]
    if "slope1" not in mono:
        return None

    keys = ["radius", "length", "rz1", "rz2", "slope1", "slope2"] if args.extended_track_shape else ["radius", "length"]
    return {key: mono[key] for key in keys}


def mirror_rotation_x(rotation):
    rot_vet = rotation.as_rotvec()
    # Flip the x-axis to apply the mirroring and then negate the whole vector to change the rotation direction
    return Rotation.from_rotvec([rot_vet[0], -rot_vet[1], -rot_vet[2]])


def try_parse_track_transform(component):
    if "Transform" not in component:
        return None
    transform = component["Transform"]
    is_root = "Transform" not in transform["m_Father"]
    if not is_root:
        parent = try_parse_track_transform(transform["m_Father"])
    else:
        parent = {
            "position": [0, 0, 0],
            "rotation": Rotation.identity(),
            "mirror_x": False,
            "negate_radius": False,
        }

    if transform["m_LocalScale"]["x"] not in {-1, 1} or transform["m_LocalScale"]["y"] != 1 or transform["m_LocalScale"]["z"] != 1:
        eprint("Unexpected scale in track transform")

    position = [transform["m_LocalPosition"][key] for key in ["x", "y", "z"]]
    rotation = Rotation.from_quat([transform["m_LocalRotation"][key] for key in ["x", "y", "z", "w"]])
    if is_root:
        # The game places the prefab root at the switch position and rotation from the scenery,
        # so the root's own placement saved in the prefab is ignored
        position = [0, 0, 0]
        rotation = Rotation.identity()
    mirror_x = transform["m_LocalScale"]["x"] == -1
    negate_radius = mirror_x

    # Apply own scaleX transform to rotation, then the parent's
    if mirror_x ^ parent["mirror_x"]:
        rotation = mirror_rotation_x(rotation)

    # Apply remaining parent transforms
    if parent["mirror_x"]:
        position[0] = -position[0]
    position = parent["position"] + parent["rotation"].apply(position)
    rotation = parent["rotation"] * rotation
    if parent["negate_radius"]:
        negate_radius = not negate_radius

    return {
        "position": position,
        "rotation": rotation,
        "mirror_x": mirror_x,
        "negate_radius": negate_radius,
    }


def calculate_track_ends(track_shape, track_transform):
    radius = track_shape["radius"]
    length = track_shape["length"]
    if radius == 0:
        local_end = np.array([0, 0, length])
        local_end_direction = np.array([0, 0, 1])
    else:
        end_angle = -length / radius
        center_to_end_angle = end_angle + np.sign(radius) * np.pi / 2
        local_end = np.array([-radius + np.sin(center_to_end_angle) * abs(radius), 0, np.cos(center_to_end_angle) * abs(radius)])
        local_end_direction = np.array([np.sin(end_angle), 0, np.cos(end_angle)])

    rotation = track_transform["rotation"]
    position = track_transform["position"]
    return {
        START: (position, rotation.apply([0, 0, -1])),
        END: (position + rotation.apply(local_end), rotation.apply(local_end_direction)),
    }


def add_connections(tracks, track_paths, prefab_name):
    tracks_by_id = {track["component_id"]: track for track in tracks}
    links = {track["component_id"]: {START: [], END: []} for track in tracks}
    closed_ends = set()

    def add_link(track_id, end, other_id, other_end):
        if other_id not in links[track_id][end]:
            links[track_id][end].append(other_id)
        if track_id not in links[other_id][other_end]:
            links[other_id][other_end].append(track_id)

    for track in tracks:
        track_id = track["component_id"]
        for end in TRACK_ENDS:
            other_id = track["declared_links"][end]
            if other_id is None:
                continue
            if other_id == track_id:
                closed_ends.add((track_id, end))
                continue
            if other_id not in tracks_by_id:
                eprint(f"Warning: {prefab_name}: track {track['data_index']} has a connection to an unknown track {other_id}")
                continue
            other_end = find_facing_end(track["ends"][end], tracks_by_id[other_id]["ends"], DECLARED_LINK_MAX_GAP)
            if other_end is None:
                eprint(f"Warning: {prefab_name}: ignoring the connection of track {track['data_index']} to track {tracks_by_id[other_id]['data_index']}, their ends do not face each other")
                continue
            add_link(track_id, end, other_id, other_end)

    for path in track_paths:
        path_track_ids = [track_id for track_id in path if track_id in tracks_by_id]
        for track_id, other_id in itertools.combinations(path_track_ids, 2):
            if track_id == other_id:
                continue
            for end in TRACK_ENDS:
                other_end = find_facing_end(tracks_by_id[track_id]["ends"][end], tracks_by_id[other_id]["ends"], PATH_LINK_MAX_GAP)
                if other_end is not None:
                    add_link(track_id, end, other_id, other_end)

    data_indices = {track["component_id"]: track["data_index"] for track in tracks}
    for track in tracks:
        track_id = track["component_id"]
        open_ends = [end for end in TRACK_ENDS if (track_id, end) not in closed_ends]
        track["connections"] = create_connections(links[track_id], open_ends, data_indices)


def find_facing_end(track_end, other_ends, max_gap):
    position, direction = track_end
    candidates = []
    for other_end, (other_position, other_direction) in other_ends.items():
        gap = np.linalg.norm(other_position - position)
        if gap <= max_gap and np.dot(direction, other_direction) <= FACING_ENDS_MAX_DOT:
            candidates.append((gap, other_end))
    return min(candidates)[1] if candidates else None


def create_connections(track_links, open_ends, data_indices):
    connections = []
    for end in TRACK_ENDS:
        if not track_links[end] and end in open_ends:
            connections.append({"type": EXTERNAL, "end": end})
        for other_id in track_links[end]:
            connections.append({"type": INTERNAL, "end": end, "internalId": get_track_name(data_indices[other_id])})
    return connections


def get_track_name(data_index):
    return f"I{data_index}"


def add_slope_profiles(tracks):
    tracks_by_name = {get_track_name(track["data_index"]): track for track in tracks}
    start_distances = calculate_path_start_distances(tracks_by_name)
    path_lengths = calculate_path_lengths(tracks_by_name, start_distances)
    for name, track in tracks_by_name.items():
        track["slope_profile"] = create_slope_profile(start_distances[name], track["shape"]["length"], path_lengths[name])


def get_internal_links(track, end):
    return [connection["internalId"] for connection in track["connections"] if connection["type"] == INTERNAL and connection["end"] == end]


def calculate_path_start_distances(tracks_by_name):
    start_distances = {}

    def get_start_distance(name, visited):
        if name in start_distances:
            return start_distances[name]
        if name in visited:
            raise ValueError(f"Cycle in the switch track connections at track {name}")
        previous_names = get_internal_links(tracks_by_name[name], START)
        if not previous_names:
            start_distances[name] = 0
            return 0
        track = tracks_by_name[name]
        previous = tracks_by_name[previous_names[0]]
        shares_start = np.linalg.norm(track["position"] - previous["position"]) < SHARED_START_MAX_DISTANCE
        previous_start = get_start_distance(previous_names[0], visited | {name})
        start_distances[name] = previous_start + (0 if shares_start else previous["shape"]["length"])
        return start_distances[name]

    for name in tracks_by_name:
        get_start_distance(name, set())
    return start_distances


def calculate_path_lengths(tracks_by_name, start_distances):
    path_lengths = {}

    def get_path_length(name, visited):
        if name in path_lengths:
            return path_lengths[name]
        if name in visited:
            raise ValueError(f"Cycle in the switch track connections at track {name}")
        own_end = start_distances[name] + tracks_by_name[name]["shape"]["length"]
        next_names = get_internal_links(tracks_by_name[name], END)
        path_lengths[name] = max([own_end] + [get_path_length(next_name, visited | {name}) for next_name in next_names])
        return path_lengths[name]

    for name in tracks_by_name:
        get_path_length(name, set())
    return path_lengths


def create_slope_profile(start_distance, length, path_length):
    end_distance = start_distance + length
    return {
        "startFraction": start_distance / path_length,
        "endFraction": end_distance / path_length,
        "elevationPerStartSlope": start_distance / 1000,
        "elevationPerSlopeChange": start_distance * start_distance / (2000 * path_length),
    }


def get_isolation_label_pos(prefab_name):
    if prefab_name.startswith("Rkp") or prefab_name.startswith("Crossing"):
        return "new Vector3(0, 0, 0)"
    return "new Vector3(0, 0, 6)"


def format_track(track):
    track_object = {
        "dataIndex": track["data_index"],
        **track["shape"],
        "pos": f"<new Vector3({", ".join([str(x) for x in track["position"].tolist()])})>",
        "rot": f"<new Quaternion({", ".join([str(x) for x in track["rotation"].as_quat().tolist()])})>",
        "speedLimit": track["speed_limit"],
        "connections": track["connections"],
    }
    if "slope_profile" in track:
        track_object["slopeProfile"] = track["slope_profile"]

    text = json.dumps(track_object)
    # Replace "<FOO>" with FOO
    text = re.sub(r'(?<!\\)"<([^<>"]+)>"', r'\1', text)
    # Remove quotes around keys
    text = re.sub(r'(?<!\\)"([a-zA-Z][a-zA-Z0-9]*)":', r'\1:', text)
    return text


def format_prefab(prefab):
    lines = [f"    '{prefab["name"]}': {{", "        tracks: {"]
    for track in prefab["tracks"]:
        lines.append(f"            '{get_track_name(track["data_index"])}': {format_track(track)},")
    lines += ["        },", f"        isolationLabelPos: {prefab["isolation_label_pos"]},", "    },"]
    return "\n".join(lines) + "\n"


def format_definitions_file(prefabs, is_v2):
    return OUTPUT_FILE_HEADERS[is_v2] + "".join(format_prefab(prefab) for prefab in prefabs) + "};\n"


def write_definitions_files(prefabs, output_directory):
    os.makedirs(output_directory, exist_ok=True)
    for is_v2, file_name in OUTPUT_FILE_NAMES.items():
        selected_prefabs = [prefab for prefab in prefabs if prefab["is_v2"] == is_v2]
        output_path = os.path.join(output_directory, file_name)
        if not selected_prefabs:
            eprint(f"No switch definitions for {output_path}, the file is left unchanged")
            continue
        with open(output_path, "w", encoding="utf8") as outfile:
            outfile.write(format_definitions_file(selected_prefabs, is_v2))
        eprint(f"Saved {len(selected_prefabs)} switch definitions to {output_path}")


def list_input_files(input_paths):
    files = []
    invalid_paths = []
    for path in input_paths:
        if os.path.isdir(path):
            files += list_directory_files(path)
        elif os.path.isfile(path):
            files.append(path)
        else:
            eprint(f"Invalid path: {path}")
            invalid_paths.append(path)
    return files, invalid_paths


def list_directory_files(directory):
    files = []
    for root, dirs, entries in os.walk(directory):
        dirs.sort()
        files += [os.path.join(root, entry) for entry in sorted(entries)]
    return files


def process_file(file_path):
    if file_path.endswith(".prefab.meta"):
        return None

    if not file_path.endswith(".prefab"):
        eprint(f"Skipping non-.prefab file: {file_path}")
        return None

    eprint(f"Processing file: {file_path}")
    with open(file_path, encoding="utf8") as infile:
        prefab = parse_prefab(infile, Path(file_path).stem)

    if prefab is None or not prefab["tracks"]:
        eprint(f"Skipping prefab without switch tracks: {file_path}")
        return None
    return prefab


def process_files(file_paths):
    prefabs = []
    failed_paths = []
    for file_path in file_paths:
        try:
            prefab = process_file(file_path)
        except Exception:
            eprint(f"Error processing {file_path}:")
            traceback.print_exc(file=sys.stderr)
            failed_paths.append(file_path)
            continue
        if prefab is not None:
            prefabs.append(prefab)
    return prefabs, failed_paths


def parse_args():
    global args

    parser = argparse.ArgumentParser(description="Generate switch definition files from TD2 Unity Prefab files")
    parser.add_argument("input_path", nargs="+", help="File or directory paths to process")
    parser.add_argument("-o", "--output-directory", default=".", help="Directory to save the definition files to (default: current directory)")
    parser.add_argument("--extended-track-shape", action="store_true", help="Save extended track shape information (default: False)")
    args = parser.parse_args()


def main():
    parse_args()

    file_paths, invalid_paths = list_input_files(args.input_path)
    prefabs, failed_paths = process_files(file_paths)

    if invalid_paths or failed_paths:
        eprint(f"Nothing saved: {len(invalid_paths)} invalid input paths, {len(failed_paths)} files could not be processed")
        sys.exit(1)
    if not prefabs:
        eprint("Nothing saved: no switch prefabs found")
        sys.exit(1)

    write_definitions_files(prefabs, args.output_directory)
    eprint("Done!")


if __name__ == "__main__":
    main()
