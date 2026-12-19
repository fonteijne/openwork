import os
import shutil
import sys
import tempfile
import unittest

HARNESS_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BRAIN_DIR = os.path.dirname(os.path.dirname(HARNESS_DIR))
sys.path.insert(0, HARNESS_DIR)

import validate  # noqa: E402


BASE = '''type: {type}
status: {status}
code_stage: organize
created: 2026-11-01
updated: 2026-11-01
summary: A test note.
lang: en
tags: []
'''


def fm(note_type, status="active", **fields):
    values = BASE.format(type=note_type, status=status)
    for key, value in fields.items():
        if isinstance(value, list):
            rendered = "[" + ", ".join('"%s"' % item for item in value) + "]"
        else:
            rendered = '"%s"' % value
        values += "%s: %s\n" % (key, rendered)
    return "---\n" + values + "---\n\n# Test\n"


class ValidatorRoutingTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = self.temp.name
        os.makedirs(os.path.join(self.root, "_system"), exist_ok=True)
        shutil.copyfile(
            os.path.join(BRAIN_DIR, "_system", "Registry.md"),
            os.path.join(self.root, "_system", "Registry.md"),
        )
        shutil.copytree(
            os.path.join(BRAIN_DIR, "HARNESS"),
            os.path.join(self.root, "HARNESS"),
        )
        schema = validate.load_schema(self.root)
        for folder in schema["content_roots"]:
            os.makedirs(os.path.join(self.root, folder), exist_ok=True)

    def tearDown(self):
        self.temp.cleanup()

    def write(self, relative_path, content):
        path = os.path.join(self.root, relative_path)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as handle:
            handle.write(content)
        return path

    def add_project(self, name):
        return self.write(
            "10 Projects/{0}/{0}.md".format(name),
            fm("project", area=""),
        )

    def add_area(self, name):
        return self.write("20 Areas/{0}/{0}.md".format(name), fm("area"))

    def errors(self):
        report, _ = validate.validate_root(self.root)
        return report.errors

    def test_project_and_area_routes_and_project_precedence(self):
        self.add_project("Atlas")
        self.add_area("Engineering")
        self.write("31 People/Alex Example.md", fm("person", role="Engineer"))
        self.write(
            "10 Projects/Atlas/Resources/Meetings/2026-11-02 Meeting - Review.md",
            fm("meeting", status="draft", primary_project="[[Atlas]]",
               area="[[Engineering]]", meeting_date="2026-11-02", attendees=["[[Alex Example]]"],
               user_verified_on="", source_type="transcript", captured_from="meeting"),
        )
        self.write(
            "20 Areas/Engineering/Resources/Sources/Source - Guidance.md",
            fm("source", status="draft", area="[[Engineering]]", source_type="document",
               informs=["[[Engineering]]"], captured_from="manual"),
        )
        self.assertEqual([], self.errors())

    def test_the_apps_own_files_in_a_working_folder_are_not_notes(self):
        # BonzaiWork keeps instructions, a task list and kept copies next to a project's notes.
        self.add_project("Atlas")
        self.write("10 Projects/Atlas/AGENTS.md", "Plain instructions, no head.\n")
        self.write("10 Projects/Atlas/Sub/claude.md", "Plain instructions, no head.\n")
        self.write("10 Projects/Atlas/taken.md", "- [ ] a task\n")
        self.write("10 Projects/Atlas/_bewaard/20261216/AGENTS (bewaard).md", "A kept copy.\n")
        self.write("10 Projects/Atlas/_gedeeld/notes.md", "The team's copy.\n")
        self.write("10 Projects/Atlas/.opencode/openwork/inbox/chat.md", "A chat note.\n")
        self.assertEqual([], self.errors())

    def test_a_note_without_a_head_in_a_working_folder_is_still_an_error(self):
        self.add_project("Atlas")
        self.write("10 Projects/Atlas/Minutes.md", "No head.\n")
        self.assertTrue(any("missing frontmatter" in error for error in self.errors()))

    def test_unresolved_owner_cannot_fall_back_to_shared_route(self):
        self.write(
            "01 Journal/Meetings/2026-11-02 Meeting - Orphan.md",
            fm("meeting", status="draft", primary_project="[[Missing Project]]",
               meeting_date="2026-11-02", attendees=[], user_verified_on="",
               source_type="transcript", captured_from="meeting"),
        )
        errors = self.errors()
        self.assertTrue(any("does not resolve to a project hub" in error for error in errors))
        self.assertFalse(any("belongs in '01 Journal/Meetings/'" in error for error in errors))

    def test_wrong_owned_path_is_rejected(self):
        self.add_project("Atlas")
        self.write(
            "02 Sources/Source - Atlas.md",
            fm("source", status="draft", primary_project="[[Atlas]]", source_type="email",
               informs=[], captured_from="email"),
        )
        self.assertTrue(any("belongs in '10 Projects/Atlas/Resources/Sources/'" in error
                            for error in self.errors()))

    def test_shared_resource_kind_selects_folder(self):
        self.write("30 Resources/Methods/Decision Review.md",
                   fm("resource", resource_kind="method", derived_from=[]))
        self.assertEqual([], self.errors())

    def test_resource_requires_registered_kind_and_route(self):
        self.write("30 Resources/Concepts/Unclassified.md", fm("resource", derived_from=[]))
        errors = self.errors()
        self.assertTrue(any("requires non-empty field 'resource_kind'" in error for error in errors))

    def test_project_owned_resource_does_not_require_shared_kind(self):
        self.add_project("Atlas")
        self.write("10 Projects/Atlas/Resources/Notes/Local.md",
                   fm("resource", primary_project="[[Atlas]]", derived_from=[]))
        self.assertEqual([], self.errors())

    def test_unknown_resource_kind_is_rejected(self):
        self.write("30 Resources/Concepts/Unknown.md",
                   fm("resource", resource_kind="framework", derived_from=[]))
        self.assertTrue(any("resource_kind: framework" in error for error in self.errors()))

    def test_area_adr_does_not_get_area_route(self):
        self.add_area("Engineering")
        self.write(
            "20 Areas/Engineering/Resources/ADRs/ADR-0001 Decision.md",
            fm("decision", status="draft", decision_status="proposed", deciders=[],
               derived_from=["[[Evidence]]"], area="[[Engineering]]"),
        )
        self.assertTrue(any("belongs in '30 Resources/ADRs/'" in error for error in self.errors()))

    def test_project_adr_numbers_are_scoped_by_project(self):
        self.add_project("Atlas")
        self.add_project("Beacon")
        for project in ("Atlas", "Beacon"):
            self.write(
                "10 Projects/{0}/Resources/ADRs/ADR-0001 Decision.md".format(project),
                fm("decision", status="draft", decision_status="proposed",
                   deciders=[], derived_from=["[[Evidence]]"], primary_project="[[{0}]]".format(project)),
            )
        self.write(
            "30 Resources/ADRs/ADR-0001 Organization decision.md",
            fm("decision", status="draft", decision_status="proposed", deciders=[],
               derived_from=["[[Evidence]]"]),
        )
        self.assertEqual([], self.errors())

    def test_duplicate_adr_number_in_same_namespace_is_rejected(self):
        self.add_project("Atlas")
        for title in ("First", "Second"):
            self.write(
                "10 Projects/Atlas/Resources/ADRs/ADR-0001 {0}.md".format(title),
                fm("decision", status="draft", decision_status="proposed", deciders=[],
                   derived_from=["[[Evidence]]"], primary_project="[[Atlas]]"),
            )
        self.assertTrue(any("ADR-0001 is duplicated" in error for error in self.errors()))

    def test_person_must_be_canonical_in_shared_people_folder(self):
        self.write("10 Projects/Atlas/Resources/Notes/Alex Example.md", fm("person"))
        self.assertTrue(any("person profiles must be canonical" in error for error in self.errors()))

    def test_duplicate_person_profiles_are_rejected(self):
        records = [
            {"path": os.path.join(self.root, "31 People/Alex Example.md"),
             "rel_path": "31 People/Alex Example.md", "fm": {"type": "person"}},
            {"path": os.path.join(self.root, "31 People/alex example.md"),
             "rel_path": "31 People/alex example.md", "fm": {"type": "person"}},
        ]
        report = validate.Report(self.root)
        validate._build_entity_indexes(records, self.root, validate.load_schema(self.root), report)
        self.assertTrue(any("duplicate person profile identity" in error for error in report.errors))

    def test_duplicate_project_hubs_are_rejected(self):
        records = [
            {"path": os.path.join(self.root, "10 Projects/Atlas/Atlas.md"),
             "rel_path": "10 Projects/Atlas/Atlas.md", "fm": {"type": "project"}},
            {"path": os.path.join(self.root, "10 Projects/atlas/atlas.md"),
             "rel_path": "10 Projects/atlas/atlas.md", "fm": {"type": "project"}},
        ]
        report = validate.Report(self.root)
        validate._build_entity_indexes(records, self.root, validate.load_schema(self.root), report)
        self.assertTrue(any("duplicate project hub identity" in error for error in report.errors))

    def test_excessive_nesting_is_rejected(self):
        self.write("10 Projects/Atlas/Resources/Notes/Deep/Too Deep.md", fm("resource", resource_kind="concept"))
        self.assertTrue(any("exceeds Registry max_nested_depth" in error for error in self.errors()))


if __name__ == "__main__":
    unittest.main()
