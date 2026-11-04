"""Exercise the installer's real sync gate without running an upgrade."""
import json
from pathlib import Path
import subprocess

SCRIPT = Path(__file__).resolve().parents[2] / "install/txc-stm-fix-upgrade.sh"


def ready(info):
    source = SCRIPT.read_text()
    function = source.split("recount_ready() {", 1)[1].split("\n}", 1)[0]
    command = 'rpc() { printf "%s" "$INFO"; }; recount_ready() {' + function + '\n}; recount_ready'
    import os
    return subprocess.run(["bash", "-c", command], env={**os.environ, "INFO": json.dumps(info)}, capture_output=True).returncode == 0


def test_initial_download_cannot_pass_balance_gate():
    assert not ready({"initialblockdownload": True, "blocks": 378127, "headers": 378127})


def test_lagging_node_cannot_pass_balance_gate():
    assert not ready({"initialblockdownload": False, "blocks": 378126, "headers": 378127})


def test_synced_node_passes_balance_gate():
    assert ready({"initialblockdownload": False, "blocks": 378127, "headers": 378127})


def test_missing_sync_state_fails_closed():
    assert not ready({})