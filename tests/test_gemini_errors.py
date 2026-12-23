import json
import subprocess
import unittest

from backend.gemini_grading import cli_failure


class GeminiFailureTests(unittest.TestCase):
    def failure(self, error, *, code=1, log="Loaded cached credentials."):
        output = json.dumps({"error": error})
        return cli_failure(subprocess.CalledProcessError(code, "gemini", output, log))

    def test_cached_credentials_log_is_not_treated_as_a_sign_in_failure(self):
        message = self.failure({"message": "Model unavailable", "code": 503})
        self.assertIn("exited with code", message)

    def test_work_account_project_requirement_takes_precedence_over_sign_in(self):
        message = self.failure({"message": "Please set GOOGLE_CLOUD_PROJECT to authenticate", "code": 41})
        self.assertIn("requires a Google Cloud project", message)

    def test_missing_cached_sign_in_explains_how_to_sign_in(self):
        message = self.failure({"message": "Please set an Auth method in your settings.json", "code": 41}, code=41)
        self.assertIn("no sign-in configured", message)

    def test_quota_error_reports_the_limit(self):
        message = self.failure({"message": "Capacity unavailable", "code": 429})
        self.assertIn("quota or rate limit", message)
