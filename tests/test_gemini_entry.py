import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from backend.gemini_grading import GradingError, command


class GeminiEntryTests(unittest.TestCase):
    def test_windows_npm_shim_uses_package_bin_for_new_and_old_releases(self):
        with tempfile.TemporaryDirectory() as folder:
            prefix = Path(folder)
            shim = prefix / "gemini.cmd"
            node = prefix / "node.exe"
            package = prefix / "node_modules" / "@google" / "gemini-cli"
            for relative_entry in ("bundle/gemini.js", "dist/index.js"):
                with self.subTest(entry=relative_entry):
                    entry = package / relative_entry
                    entry.parent.mkdir(parents=True)
                    entry.touch()
                    (package / "package.json").write_text(
                        json.dumps({"bin": {"gemini": relative_entry}}), encoding="utf-8"
                    )
                    with patch.dict(os.environ, {"ADDA_GEMINI_ENTRY": ""}), patch(
                        "backend.gemini_grading.shutil.which", side_effect=[str(node), str(shim)]
                    ):
                        self.assertEqual(command()[:2], [str(node), str(entry.resolve())])

    def test_explicit_override_works_without_a_launcher(self):
        with tempfile.TemporaryDirectory() as folder:
            entry = Path(folder) / "custom entry.mjs"
            entry.touch()
            with patch.dict(os.environ, {"ADDA_GEMINI_ENTRY": str(entry)}), patch(
                "backend.gemini_grading.shutil.which", return_value="node"
            ) as which:
                self.assertEqual(command()[:2], ["node", str(entry.resolve())])
                which.assert_called_once_with("node")

    def test_stale_override_has_an_actionable_error(self):
        with patch.dict(os.environ, {"ADDA_GEMINI_ENTRY": "nonexistent-entry.js"}), patch(
            "backend.gemini_grading.shutil.which", return_value="node"
        ):
            with self.assertRaisesRegex(GradingError, "Clear the override"):
                command()
