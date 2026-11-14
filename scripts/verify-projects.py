"""Run the portfolio's local regression suites without calling models or hardware."""
from concurrent.futures import ThreadPoolExecutor
from datetime import date
import json
import os
from pathlib import Path
import platform
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
PYTHON = sys.executable
TEST_ENV = dict(os.environ, PYTHONIOENCODING="utf-8", **{
    name: PYTHON for name in ("MONITOR_PYTHON", "CONTENT_QA_PYTHON", "ROUTER_PYTHON", "RAG_PYTHON", "PROMPTOPS_PYTHON", "AGENTFLOW_TEST_PYTHON")
})
SUITES = {
    "AgentFlow-Visualizer": [[PYTHON, "-m", "unittest", "discover", "-s", "tests", "-p", "test_*.py"], ["node", "--test", "tests/engine.test.cjs"]],
    "PromptOps-Evaluation-Lab": [[PYTHON, "-m", "unittest", "discover", "-s", "backend", "-p", "test_*.py"], ["node", "--test", "tests/engine.test.cjs"]],
    "RAG-Evaluation-Studio": [[PYTHON, "-m", "unittest", "discover", "-s", "backend", "-p", "test_*.py"], ["node", "--test", "tests/engine.test.cjs"]],
    "Agent-Run-Monitor": [[PYTHON, "-m", "unittest", "discover", "-s", "backend", "-p", "test_*.py"], ["node", "--test", "tests/data.test.cjs"]],
    "AI-Content-QA-Workbench": [[PYTHON, "-m", "unittest", "discover", "-s", "backend", "-p", "test_*.py"], ["node", "--test", "tests/data.test.cjs"]],
    "Model-Router-Sandbox": [[PYTHON, "-m", "unittest", "discover", "-s", "backend", "-p", "test_*.py"], ["node", "--test", "tests/engine.test.cjs"]],
    "AI-Dataset-Curation-Lab": [[PYTHON, "-m", "unittest", "discover", "-s", "backend", "-p", "test_*.py"], ["node", "scripts/test_engine.js"]],
    "AI-Connect-Four-Arena": [[PYTHON, "-m", "unittest", "discover", "-s", "backend/tests", "-p", "test_*.py"], ["node", "scripts/test_engine.js"]],
    "AI-Video-Insight-Lab": [[PYTHON, "-m", "unittest", "discover", "-s", "backend/tests", "-p", "test_*.py"], ["node", "scripts/test_engine.js"]],
    "AutoVision-Copilot": [["node", "test_engine.js"]],
    "AutoRisk-Lab": [[PYTHON, "-m", "unittest", "discover", "-s", "scripts", "-p", "test_evaluate.py"], ["node", "scripts/test_engine.js"]],
    "Vehicle-Manual-RAG-Copilot": [[PYTHON, "-m", "unittest", "discover", "-s", "backend", "-p", "test_*.py"], ["node", "scripts/test_engine.js"]],
    "PID-Auto-Tuning-Dashboard": [["node", "--test", "tests/engine.test.js"]],
    "Auto-Parking-Trajectory-Simulator": [["node", "--test", "engine.test.cjs"]],
    "CAN-Sentinel": [[PYTHON, "-m", "unittest", "discover", "-s", "backend", "-p", "test_*.py"]],
    "Parking-Planner-Lab": [[PYTHON, "-m", "unittest", "discover", "-s", "algorithms", "-p", "test_*.py"], ["node", "--test", "web/engine.test.cjs"]],
    "Mechanism-Kinematics-Lab": [[PYTHON, "-m", "unittest", "discover", "-p", "test.py"], ["node", "--test", "engine.test.cjs"]],
    "Industrial-Motor-Health-Dashboard": [["node", "--test", "alarm.test.cjs"]],
}


def run_suite(item):
    directory, commands = item
    passed = 0
    failures = []
    for command in commands:
        try:
            result = subprocess.run(command, cwd=ROOT / directory, env=TEST_ENV, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=180)
            if result.returncode == 0:
                passed += 1
            else:
                failures.append(" ".join(command[1:]) + "\n" + result.stdout + result.stderr)
        except (OSError, subprocess.TimeoutExpired) as error:
            failures.append(str(error))
    return directory, passed, len(commands), failures


def main():
    checks = []
    failed = False
    with ThreadPoolExecutor(max_workers=3) as executor:
        for directory, passed, total, failures in executor.map(run_suite, SUITES.items()):
            status = "通过" if not failures else "未通过"
            print(f"{directory}: {passed}/{total} commands passed", flush=True)
            for failure in failures:
                print(failure, file=sys.stderr)
            failed |= bool(failures)
            checks.append({"name": directory, "status": status, "detail": f"{passed}/{total} 条本地回归验证命令通过；未调用真实模型或硬件。"})
    report = {"date": date.today().isoformat(), "environment": f"Python {platform.python_version()} / Node / {platform.system()}", "checks": checks}
    # A failed run must not replace a previously published successful report.
    if not failed and "--publish" in sys.argv:
        (ROOT / "portfolio/verification.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return int(failed)


if __name__ == "__main__":
    raise SystemExit(main())
