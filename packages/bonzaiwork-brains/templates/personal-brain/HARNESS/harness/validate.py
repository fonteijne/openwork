#!/usr/bin/env python3
"""Structural validator for the PARA + CODE brain.

Reads vocabulary and project-first routing rules from _system/Registry.md.
Standard library only.

Usage:
    python3 HARNESS/harness/validate.py [--root PATH] [--quiet]

Exit code 0 when there are no errors (warnings allowed), 1 otherwise.
"""
import argparse
import os
import re
import sys

DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
WIKILINK_RE = re.compile(r"\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]")
OWNER_LINK_RE = re.compile(r"^\s*\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]\s*$")
NON_EMPTY = ["type", "status", "code_stage", "created", "updated", "summary", "lang"]
FILENAME_RULES = {
    "journal": (re.compile(r"^\d{4}-\d{2}-\d{2}\.md$"), "YYYY-MM-DD.md"),
    "meeting": (re.compile(r"^\d{4}-\d{2}-\d{2} Meeting - .+\.md$"), "YYYY-MM-DD Meeting - Title.md"),
    "source": (re.compile(r"^Source - .+\.md$"), "Source - Title.md"),
    "decision": (re.compile(r"^ADR-\d{4} .+\.md$"), "ADR-NNNN Title.md"),
}
ADR_NUMBER_RE = re.compile(r"^ADR-(\d{4}) .+\.md$")
DECISION_TO_STATUS = {
    "proposed": "draft",
    "accepted": "active",
    "deprecated": "archived",
    "superseded": "superseded",
}


def scalar(text):
    text = text.strip()
    if len(text) >= 2 and text[0] == text[-1] and text[0] in "\"'":
        return text[1:-1]
    return text


def parse_value(text):
    text = text.strip()
    if text.startswith("[") and text.endswith("]"):
        inner = text[1:-1].strip()
        if not inner:
            return []
        return [scalar(part) for part in inner.split(",")]
    return scalar(text)


def parse_yaml(lines):
    """Parse this project's small YAML subset: scalars, flow lists,
    block lists, and one level of nested mappings."""
    data = {}
    key = None
    for raw in lines:
        if not raw.strip() or raw.lstrip().startswith("#"):
            continue
        indent = len(raw) - len(raw.lstrip())
        line = raw.strip()
        if indent == 0:
            if ":" not in line:
                raise ValueError("cannot parse line: %r" % raw)
            key, _, rest = line.partition(":")
            key = key.strip()
            data[key] = parse_value(rest) if rest.strip() else None
            continue
        if key is None:
            raise ValueError("indented line without a key: %r" % raw)
        if line.startswith("- "):
            if data[key] is None:
                data[key] = []
            if not isinstance(data[key], list):
                raise ValueError("mixed list and mapping under %r" % key)
            data[key].append(scalar(line[2:]))
        elif ":" in line:
            if data[key] is None:
                data[key] = {}
            if not isinstance(data[key], dict):
                raise ValueError("mixed mapping and list under %r" % key)
            sub, _, rest = line.partition(":")
            data[key][sub.strip()] = parse_value(rest)
        else:
            raise ValueError("cannot parse line: %r" % raw)
    for k, v in data.items():
        if v is None:
            data[k] = ""
    return data


def read_frontmatter(path):
    with open(path, encoding="utf-8") as handle:
        lines = handle.read().splitlines()
    if not lines or lines[0].strip() != "---":
        return None, lines
    for end in range(1, len(lines)):
        if lines[end].strip() == "---":
            return parse_yaml(lines[1:end]), lines
    raise ValueError("frontmatter is not closed")


def load_schema(root):
    path = os.path.join(root, "_system", "Registry.md")
    if not os.path.isfile(path):
        raise SystemExit("error: registry not found at %s" % path)
    with open(path, encoding="utf-8") as handle:
        lines = handle.read().splitlines()
    start = None
    for i, line in enumerate(lines):
        if line.strip() == "```yaml schema":
            start = i + 1
        elif start is not None and line.strip() == "```":
            return parse_yaml(lines[start:i])
    raise SystemExit("error: no ```yaml schema block in %s" % path)


def empty(value):
    return value is None or value == "" or value == []


class Report:
    def __init__(self, root):
        self.root = root
        self.errors = []
        self.warnings = []

    def rel(self, path):
        return os.path.relpath(path, self.root)

    def error(self, path, message):
        self.errors.append("%s: %s" % (self.rel(path), message))

    def warn(self, path, message):
        self.warnings.append("%s: %s" % (self.rel(path), message))


def _path_key(path):
    """Normalize a brain-relative note path for case-insensitive lookup."""
    return os.path.normpath(path).replace(os.sep, "/").strip("/").casefold()


def _safe_parts(path):
    path = path.replace("\\", "/")
    if path.startswith("/"):
        return None
    parts = [part for part in path.split("/") if part not in ("", ".")]
    if any(part == ".." for part in parts):
        return None
    return parts


def validate_schema(schema):
    required_keys = ("required", "enums", "content_roots", "type_roots",
                     "route_rules", "type_required", "tags", "max_nested_depth")
    missing = [key for key in required_keys if key not in schema]
    if missing:
        raise SystemExit("error: registry schema lacks %s" % ", ".join("'%s'" % k for k in missing))
    if not isinstance(schema["content_roots"], list) or not schema["content_roots"]:
        raise SystemExit("error: registry content_roots must be a non-empty list")
    roots = set(schema["content_roots"])
    if len(roots) != len(schema["content_roots"]):
        raise SystemExit("error: registry content_roots contains duplicates")
    if not isinstance(schema["type_roots"], dict) or not isinstance(schema["route_rules"], dict):
        raise SystemExit("error: type_roots and route_rules must be mappings")
    for key, value in schema["type_roots"].items():
        parts = _safe_parts(value)
        if not parts or len(parts) != 1 or parts[0] not in roots:
            raise SystemExit("error: type_roots.%s must name one content root" % key)
    try:
        depth = int(schema["max_nested_depth"])
    except (TypeError, ValueError):
        raise SystemExit("error: max_nested_depth must be an integer")
    if depth < 0:
        raise SystemExit("error: max_nested_depth must be non-negative")

    allowed_modes = {"project", "area", "shared", "shared_kind"}
    if set(schema["route_rules"]) - set(schema["type_roots"]):
        raise SystemExit("error: route_rules names an unknown note type")
    for note_type, rules in schema["route_rules"].items():
        if note_type not in schema["type_roots"] or not isinstance(rules, list) or not rules:
            raise SystemExit("error: invalid route_rules entry for '%s'" % note_type)
        for rule in rules:
            mode, separator, destination = rule.partition(":")
            if not separator or mode not in allowed_modes or not destination:
                raise SystemExit("error: invalid route rule %r for '%s'" % (rule, note_type))
            if mode == "shared_kind" and "{resource_kind_folder}" not in destination:
                raise SystemExit("error: shared_kind route for '%s' must use {resource_kind_folder}" % note_type)
            if mode != "shared_kind" and ("{" in destination or "}" in destination):
                raise SystemExit("error: unsupported placeholder in route %r" % rule)
            if mode in ("shared", "shared_kind"):
                route = destination.replace("{resource_kind_folder}", "Concepts")
                parts = _safe_parts(route)
                if not parts or parts[0] not in roots:
                    raise SystemExit("error: shared route %r must begin at a content root" % rule)
            elif not _safe_parts(destination):
                raise SystemExit("error: unsafe owner route %r" % rule)

    kind_folders = schema.get("resource_kind_folders", {})
    kinds = schema.get("enums", {}).get("resource_kind", [])
    if not isinstance(kind_folders, dict) or set(kind_folders) != set(kinds):
        raise SystemExit("error: resource_kind_folders must map every resource_kind exactly once")
    for folder in kind_folders.values():
        if not isinstance(folder, str) or not folder or "/" in folder or "\\" in folder or folder in (".", ".."):
            raise SystemExit("error: resource_kind_folders values must be single directory names")
    for note_type, rules in schema["route_rules"].items():
        modes = [rule.partition(":")[0] for rule in rules]
        if modes.count("shared") + modes.count("shared_kind") != 1:
            raise SystemExit("error: route_rules.%s must contain exactly one shared fallback" % note_type)


# What BonzaiWork keeps next to a project's notes in its working folder: instruction files, the task list, and the
# folders of kept copies and of the team's read-only copy. They are not notes and carry no head.
NOT_NOTES = {"agents.md", "claude.md", "context.md", "taken.md"}
NOT_NOTE_FOLDERS = {"_bewaard", "_gedeeld"}


def _read_records(root, schema, report):
    records = []
    try:
        max_depth = int(schema["max_nested_depth"])
    except (TypeError, ValueError):
        max_depth = 0
    for folder in schema["content_roots"]:
        folder_path = os.path.join(root, folder)
        if not os.path.isdir(folder_path):
            report.error(folder_path, "content folder missing")
            continue
        for dirpath, dirnames, filenames in os.walk(folder_path):
            dirnames[:] = sorted(
                d for d in dirnames if not d.startswith(".") and d.casefold() not in NOT_NOTE_FOLDERS
            )
            rel_to_root = os.path.relpath(dirpath, folder_path)
            depth = 0 if rel_to_root == "." else len(rel_to_root.split(os.sep))
            if depth > max_depth:
                report.error(dirpath, "nested path exceeds Registry max_nested_depth (%d)" % max_depth)
            for name in sorted(filenames):
                if not name.endswith(".md") or name.casefold() in NOT_NOTES:
                    continue
                path = os.path.join(dirpath, name)
                record = {
                    "path": path,
                    "rel_path": os.path.relpath(path, root),
                    "folder_root": folder,
                    "fm": None,
                    "lines": [],
                }
                try:
                    fm, lines = read_frontmatter(path)
                except (OSError, UnicodeError, ValueError) as exc:
                    report.error(path, "invalid frontmatter (%s)" % exc)
                    records.append(record)
                    continue
                if fm is None:
                    report.error(path, "missing frontmatter")
                    record["lines"] = lines
                else:
                    record["fm"] = fm
                    record["lines"] = lines
                records.append(record)
    return records


def _hub_is_canonical(record, root, schema, note_type):
    root_name = schema["type_roots"].get(note_type)
    if not root_name:
        return False, None
    root_dir = os.path.join(root, root_name)
    note_dir = os.path.dirname(record["path"])
    try:
        relative_dir = os.path.relpath(note_dir, root_dir)
    except ValueError:
        return False, None
    parts = relative_dir.split(os.sep) if relative_dir != "." else []
    stem = os.path.splitext(os.path.basename(record["path"]))[0]
    if len(parts) != 1 or not parts[0] or parts[0] != stem:
        return False, None
    return True, os.path.relpath(note_dir, root)


def _build_entity_indexes(records, root, schema, report):
    indexes = {"project": {}, "area": {}, "person": {}, "path": {}}
    identity_records = {"project": [], "area": [], "person": []}
    for record in records:
        record["canonical_entity"] = False
        record["entity_dir"] = None
    for record in records:
        fm = record["fm"]
        if fm is None:
            continue
        note_type = fm.get("type")
        if note_type not in identity_records:
            continue
        stem = os.path.splitext(os.path.basename(record["path"]))[0]
        key = stem.casefold()
        identity_records[note_type].append((key, record))
        if note_type in ("project", "area"):
            canonical, entity_dir = _hub_is_canonical(record, root, schema, note_type)
            record["canonical_entity"] = canonical
            record["entity_dir"] = entity_dir
            if not canonical:
                root_name = schema["type_roots"].get(note_type, "<unknown>")
                report.error(record["path"], "%s hub must be '%s/<Hub>/<Hub>.md'" % (note_type, root_name))
            else:
                indexes["path"][_path_key(os.path.splitext(record["rel_path"])[0])] = record
        else:
            people_root = schema["type_roots"].get("person", "31 People")
            expected_dir = os.path.join(root, people_root)
            canonical = os.path.dirname(record["path"]) == expected_dir
            record["canonical_entity"] = canonical
            record["entity_dir"] = os.path.relpath(expected_dir, root) if canonical else None
            if not canonical:
                report.error(record["path"], "person profiles must be canonical files directly in '%s/'" % people_root)
            else:
                indexes["path"][_path_key(os.path.splitext(record["rel_path"])[0])] = record
        indexes[note_type].setdefault(key, []).append(record)

    for note_type, entries in identity_records.items():
        grouped = {}
        for key, record in entries:
            grouped.setdefault(key, []).append(record)
        for key, matches in grouped.items():
            if len(matches) > 1:
                label = {"project": "project hub", "area": "area hub", "person": "person profile"}[note_type]
                for record in matches:
                    report.error(record["path"], "duplicate %s identity '%s'" % (label, key))
    return indexes


def _owner_target(value):
    if not isinstance(value, str):
        return None
    match = OWNER_LINK_RE.match(value)
    return match.group(1).strip() if match else None


def _resolve_entity(value, target_type, indexes, path, field, report):
    if not isinstance(value, str):
        report.error(path, "'%s' must be a single wikilink to a %s hub" % (field, target_type))
        return None
    target = _owner_target(value)
    if not target:
        report.error(path, "'%s' must be a single wikilink to a %s hub" % (field, target_type))
        return None
    target = target.split("#", 1)[0].strip().replace("\\", "/")
    if target.lower().endswith(".md"):
        target = target[:-3]
    if "/" in target:
        record = indexes["path"].get(_path_key(target))
        matches = [record] if record and record["fm"].get("type") == target_type else []
    else:
        matches = indexes[target_type].get(target.casefold(), [])
    if not matches:
        report.error(path, "'%s' link [[%s]] does not resolve to a %s hub" % (field, target, target_type))
        return None
    if len(matches) > 1:
        report.error(path, "'%s' link [[%s]] is ambiguous; use a path-qualified wikilink" % (field, target))
        return None
    record = matches[0]
    if not record.get("canonical_entity"):
        report.error(path, "'%s' link [[%s]] targets a non-canonical %s hub" % (field, target, target_type))
        return None
    return record


def _build_relationships(records, indexes, report):
    resolved = {}
    for record in records:
        fm = record["fm"]
        if fm is None:
            continue
        note_type = fm.get("type")
        for field, target_type in (("primary_project", "project"), ("area", "area")):
            value = fm.get(field)
            if not empty(value):
                resolved[(record["rel_path"], field)] = _resolve_entity(
                    value, target_type, indexes, record["path"], field, report
                )
            else:
                resolved[(record["rel_path"], field)] = None

        related = fm.get("related_projects")
        if not empty(related):
            if not isinstance(related, list):
                report.error(record["path"], "'related_projects' must be a list of project wikilinks")
            else:
                for link in related:
                    _resolve_entity(link, "project", indexes, record["path"], "related_projects", report)
        people_field = "attendees" if note_type == "meeting" else "deciders" if note_type == "decision" else None
        if people_field:
            people = fm.get(people_field)
            if not isinstance(people, list):
                report.error(record["path"], "'%s' must be a list of person wikilinks" % people_field)
            else:
                for link in people:
                    _resolve_entity(link, "person", indexes, record["path"], people_field, report)
    return resolved


def _route_parts(relative_path):
    parts = _safe_parts(relative_path)
    return parts


def _resolve_directory(record, root, schema, indexes, relationships, report):
    fm = record["fm"]
    if fm is None:
        return None
    note_type = fm.get("type")
    type_roots = schema["type_roots"]
    root_name = type_roots.get(note_type)
    if not root_name:
        return None
    if note_type in ("project", "area"):
        if record.get("canonical_entity"):
            return record["entity_dir"]
        return root_name
    rules = schema.get("route_rules", {}).get(note_type)
    if rules is None:
        return root_name
    for rule in rules:
        mode, _, destination = rule.partition(":")
        if mode in ("project", "area"):
            field = "primary_project" if mode == "project" else "area"
            value = fm.get(field)
            if empty(value):
                continue
            if mode == "area" and not empty(fm.get("primary_project")):
                continue  # Project ownership takes precedence over area context.
            owner = relationships.get((record["rel_path"], field))
            if owner is None:
                return None  # Never route an unresolved owner into a shared fallback.
            parts = _route_parts(destination)
            if not parts:
                report.error(record["path"], "unsafe owner route in Registry: %r" % rule)
                return None
            return os.path.normpath(os.path.join(owner["entity_dir"], *parts))
        if mode == "shared":
            parts = _route_parts(destination)
            if not parts:
                report.error(record["path"], "unsafe shared route in Registry: %r" % rule)
                return None
            return os.path.join(*parts)
        if mode == "shared_kind":
            kind = fm.get("resource_kind")
            folders = schema.get("resource_kind_folders", {})
            if empty(kind):
                report.error(record["path"], "shared resource requires non-empty 'resource_kind'")
                return None
            folder = folders.get(kind)
            if not folder:
                report.error(record["path"], "no shared folder registered for resource_kind '%s'" % kind)
                return None
            target = destination.replace("{resource_kind_folder}", folder)
            if "{" in target or "}" in target:
                report.error(record["path"], "unsupported placeholder in Registry route %r" % rule)
                return None
            parts = _route_parts(target)
            if not parts:
                report.error(record["path"], "unsafe shared route in Registry: %r" % rule)
                return None
            return os.path.join(*parts)
        report.error(record["path"], "unsupported route mode '%s' in Registry" % mode)
        return None
    report.error(record["path"], "Registry has no applicable route for type '%s'" % note_type)
    return None


def _same_relative_dir(actual, expected):
    return os.path.normcase(os.path.normpath(actual)) == os.path.normcase(os.path.normpath(expected))


def _collect_names(root):
    names = set()
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if not d.startswith(".")]
        for filename in filenames:
            path = os.path.join(dirpath, filename)
            names.add(filename.casefold())
            if filename.endswith(".md"):
                names.add(filename[:-3].casefold())
                names.add(_path_key(os.path.relpath(path, root)[:-3]))
    return names


def check_note(record, schema, report, expected_dir):
    path = record["path"]
    fm = record["fm"]
    lines = record["lines"]
    if fm is None:
        return []

    for field in schema["required"]:
        if field not in fm:
            report.error(path, "missing required field '%s'" % field)
    for field in NON_EMPTY:
        if field in fm and empty(fm[field]):
            report.error(path, "required field '%s' is empty" % field)

    for field, allowed in schema["enums"].items():
        value = fm.get(field)
        if empty(value):
            continue
        if isinstance(value, list) or value not in allowed:
            report.error(path, "'%s: %s' not in registry %s" % (field, value, allowed))

    for field in schema.get("dates", []):
        value = fm.get(field)
        if not empty(value) and not DATE_RE.match(str(value)):
            report.error(path, "'%s' must be YYYY-MM-DD, got %r" % (field, value))

    tags = fm.get("tags", [])
    if not isinstance(tags, list):
        report.error(path, "'tags' must be a list")
    else:
        for tag in tags:
            if tag not in schema["tags"]:
                report.error(path, "tag '%s' not in registry" % tag)

    note_type = fm.get("type")
    for field in schema["type_required"].get(note_type, []):
        if field not in fm:
            report.error(path, "type '%s' requires field '%s'" % (note_type, field))
    if note_type == "resource" and empty(fm.get("resource_kind")) and empty(fm.get("primary_project")) and empty(fm.get("area")):
        report.error(path, "shared type 'resource' requires non-empty field 'resource_kind'")
    if note_type == "resource" and not empty(fm.get("resource_kind")):
        allowed_kinds = schema.get("enums", {}).get("resource_kind", [])
        if fm.get("resource_kind") not in allowed_kinds:
            report.error(path, "'resource_kind: %s' not in registry %s" % (fm.get("resource_kind"), allowed_kinds))

    if expected_dir is not None:
        actual_dir = os.path.relpath(os.path.dirname(path), report.root)
        if not _same_relative_dir(actual_dir, expected_dir):
            report.error(path, "type '%s' belongs in '%s/', found in '%s/'" % (note_type, expected_dir, actual_dir))

    if note_type in ("project", "area"):
        folder_name = os.path.basename(os.path.dirname(path))
        filename_stem = os.path.splitext(os.path.basename(path))[0]
        if folder_name != filename_stem:
            report.error(path, "%s hub filename must match its containing folder '%s.md'" % (note_type, folder_name))

    rule = FILENAME_RULES.get(note_type)
    if rule and not rule[0].match(os.path.basename(path)):
        report.error(path, "filename must match '%s'" % rule[1])

    if fm.get("status") == "superseded" and empty(fm.get("superseded_by")):
        report.error(path, "status 'superseded' requires 'superseded_by'")

    if note_type == "decision":
        decision_status = fm.get("decision_status")
        expected_status = DECISION_TO_STATUS.get(decision_status)
        if expected_status and fm.get("status") != expected_status:
            report.error(path, "decision_status '%s' requires status '%s'" % (decision_status, expected_status))
        if decision_status == "accepted":
            if empty(fm.get("decided_on")):
                report.error(path, "accepted decision requires 'decided_on'")
            if empty(fm.get("derived_from")):
                report.error(path, "accepted decision requires evidence in 'derived_from'")
        if decision_status == "superseded" and empty(fm.get("superseded_by")):
            report.error(path, "superseded decision requires 'superseded_by'")

    if note_type == "source" and empty(fm.get("informs")):
        report.warn(path, "source has empty 'informs'")
    if note_type in ("resource", "output") and empty(fm.get("derived_from")):
        report.warn(path, "%s has no 'derived_from'" % note_type)

    links = []
    for line_no, line in enumerate(lines, start=1):
        for match in WIKILINK_RE.finditer(line):
            links.append((line_no, match.group(1).strip()))
    return links


def check_routes(root, report):
    map_path = os.path.join(root, "HARNESS", "MAP.md")
    if not os.path.isfile(map_path):
        report.error(map_path, "missing")
        return
    with open(map_path, encoding="utf-8") as handle:
        for line in handle:
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if len(cells) >= 3 and cells[1] == "available":
                target = cells[2].strip("`")
                if not os.path.isfile(os.path.join(root, "HARNESS", target)):
                    report.error(map_path, "available route '%s' points to missing file '%s'" % (cells[0], target))


def validate_root(root):
    root = os.path.abspath(root)
    schema = load_schema(root)
    validate_schema(schema)
    report = Report(root)
    records = _read_records(root, schema, report)
    indexes = _build_entity_indexes(records, root, schema, report)
    relationships = _build_relationships(records, indexes, report)
    names = _collect_names(root)
    for record in records:
        expected_dir = _resolve_directory(record, root, schema, indexes, relationships, report)
        for line_no, target in check_note(record, schema, report, expected_dir):
            if target.casefold() not in names and _path_key(target) not in names:
                report.warn(record["path"], "line %d: unresolved link [[%s]]" % (line_no, target))
    _check_adr_numbers(records, root, schema, indexes, relationships, report)
    check_routes(root, report)
    return report, len(records)


def _check_adr_numbers(records, root, schema, indexes, relationships, report):
    namespaces = {}
    adr_root = schema["type_roots"].get("decision", "30 Resources")
    for record in records:
        fm = record["fm"]
        if fm is None or fm.get("type") != "decision":
            continue
        match = ADR_NUMBER_RE.match(os.path.basename(record["path"]))
        if not match:
            continue  # check_note reports the filename violation.
        project = relationships.get((record["rel_path"], "primary_project"))
        if not empty(fm.get("primary_project")) and project is None:
            continue  # The unresolved owner already has a precise error.
        namespace = _path_key(project["entity_dir"]) if project else _path_key(adr_root)
        number = match.group(1)
        key = (namespace, number)
        namespaces.setdefault(key, []).append(record)
    for (namespace, number), matches in namespaces.items():
        if len(matches) > 1:
            for record in matches:
                report.error(record["path"], "ADR-%s is duplicated in namespace '%s'" % (number, namespace))


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    default_root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    parser.add_argument("--root", default=default_root, help="brain root (default: %(default)s)")
    parser.add_argument("--quiet", action="store_true", help="print only errors and the summary")
    args = parser.parse_args(argv)

    report, notes = validate_root(args.root)
    for message in report.errors:
        print("ERROR   " + message)
    if not args.quiet:
        for message in report.warnings:
            print("WARNING " + message)
    print("%d notes checked, %d errors, %d warnings" % (notes, len(report.errors), len(report.warnings)))
    return 1 if report.errors else 0


if __name__ == "__main__":
    sys.exit(main())
