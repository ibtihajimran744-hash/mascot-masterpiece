"""
Achievo AI chat — Modal deployment (replacement for the broken DeepSeek-V4-Flash server).

WHY THIS FILE EXISTS
--------------------
The previous deployment (SGLang serving `deepseek-ai/DeepSeek-V4-Flash`) never
became usable. On every cold boot SGLang entered a DeepGEMM JIT pre-compile that
takes 10–20 minutes, and Modal's default startup timeout is only ~5 seconds, so
Modal killed the container while it was still compiling kernels. Result: ~21
minutes of "starting", then exit, then permanent HTTP 503.

This deployment fixes that by swapping in a much smaller, fully SGLang-compatible
model (Qwen2.5-7B-Instruct) that:
  * needs NO DeepGEMM JIT compilation at all (plain BF16 on a single A10G),
  * boots in ~1–2 minutes (weights are baked into the image + cached in a Volume),
  * exposes the exact same OpenAI-compatible `/v1/chat/completions` API, and
  * is served under the ALIAS `deepseek-v4-flash` (--served-model-name), so the
    Achievo app's existing config keeps working with ZERO changes to the Keys tab.

DEPLOY (from a machine with the Modal CLI logged into your account)
-------------------------------------------------------------------
    pip install modal
    modal token new
    modal deploy modal/achievo_llm.py

The app is named `deepseek-v4-flash-server` on purpose: deploying in place keeps
the existing web endpoint URL (https://ibtihajimran744--ep-deepseek-v4-flash-server.us-west.modal.direct),
so `ACHIEVO_CHAT_BASE_URL` in the Keys tab keeps working. If Modal shows a new URL
after deploy, copy it from the app page into `ACHIEVO_CHAT_BASE_URL` — that is the
only key that would ever need to change.

Model swap: change MODEL_ID to run something else. If you go back to a V4-class
FP8 model you must ALSO pre-compile DeepGEMM in the image build (see the comment
near `_download_weights`) and use a Hopper/Blackwell GPU — not needed for Qwen.
"""

import subprocess
import time
import urllib.request

import modal

# ---------------------------------------------------------------------------
# Config
# ---------------------------------------------------------------------------
# Small, fast-booting, OpenAI-compatible model. No DeepGEMM JIT needed.
MODEL_ID = "Qwen/Qwen2.5-7B-Instruct"

# The name clients use to call the model. Kept as the legacy name so the
# Achievo app's `ACHIEVO_CHAT_MODEL` / code default ("deepseek-v4-flash")
# requires no changes after this deploy.
SERVED_MODEL_NAME = "deepseek-v4-flash"

PORT = 8000  # SGLang must listen on the port Modal's proxy forwards to.
STARTUP_TIMEOUT = 20 * 60  # seconds — generous so the very first boot can finish.

app = modal.App("deepseek-v4-flash-server")  # same app name -> same endpoint URL

# Persistent caches so weights (and any future kernel artifacts) survive
# redeploys and cold boots.
HF_CACHE = modal.Volume.from_name("achievo-hf-cache", create_if_missing=True)
DEEPGEMM_CACHE = modal.Volume.from_name("achievo-deepgemm-cache", create_if_missing=True)
CACHE_DIRS = {
    "/root/.cache/huggingface": HF_CACHE,
    "/root/.cache/deep_gemm": DEEPGEMM_CACHE,
}


def _download_weights() -> None:
    """Download the model weights once, at image build time (CPU only)."""
    from huggingface_hub import snapshot_download

    snapshot_download(MODEL_ID)
    # If you switch MODEL_ID to an FP8 / V4-class model, also run this build
    # step on a Hopper GPU to pre-compile DeepGEMM kernels:
    #   subprocess.run(
    #       f"python3 -m sglang.compile_deep_gemm --model-path {MODEL_ID} --tp 1",
    #       shell=True, check=True,
    #   )
    # with run_function(gpu="H100") — otherwise every cold boot pays the
    # 10–20 minute JIT compile that killed the old deployment.


image = (
    # Pin a specific release tag for reproducibility if you prefer, e.g.
    # modal.Image.from_registry("lmsysorg/sglang:v0.4.5.post1-cu121")
    modal.Image.from_registry("lmsysorg/sglang:latest")
    .run_function(_download_weights, volumes={"/root/.cache/huggingface": HF_CACHE})
)


@app.cls(
    image=image,
    gpu="A10G",  # 24 GB — plenty for Qwen2.5-7B in BF16. Swap freely.
    timeout=30 * 60,  # per-request cap; generous for long generations
    allow_concurrent_inputs=True,
    scaledown_window=20 * 60,  # keep the container warm 20 min after last chat
    min_containers=0,  # 0 = scale to zero (cheapest); 1 = always warm (fastest)
    volumes=CACHE_DIRS,
)
# If your Modal SDK version doesn't know `@app.server`, replace these two lines
# with `@modal.web_server(port=PORT, startup_timeout=STARTUP_TIMEOUT, requires_proxy_auth=True)`.
@app.server(
    port=PORT,
    startup_timeout=STARTUP_TIMEOUT,  # the fix: don't kill a slow cold boot
    target_concurrency=8,
    unauthenticated=False,  # keep proxy auth (Bearer wk-<id>.ws-<secret>)
)
class AchievoLLM:
    """Runs SGLang inside the container and exposes it on port 8000."""

    @modal.enter()
    def _start(self) -> None:
        cmd = [
            "python",
            "-m",
            "sglang.launch_server",
            "--model-path", MODEL_ID,
            "--served-model-name", SERVED_MODEL_NAME,
            "--host", "0.0.0.0",
            "--port", str(PORT),
            "--trust-remote-code",
            "--max-running-requests", "8",
        ]
        self._proc = subprocess.Popen(cmd)
        self._wait_ready()

    @modal.exit()
    def _stop(self) -> None:
        proc = getattr(self, "_proc", None)
        if proc is not None:
            proc.terminate()
            try:
                proc.wait(timeout=30)
            except subprocess.TimeoutExpired:
                proc.kill()

    def _wait_ready(self, timeout: float = STARTUP_TIMEOUT) -> None:
        """Block until SGLang's /health responds, or fail loudly with the
        subprocess's exit code so the Modal logs tell you exactly why."""
        deadline = time.time() + timeout
        while time.time() < deadline:
            if self._proc.poll() is not None:
                raise RuntimeError(
                    f"SGLang exited early with code {self._proc.returncode} — "
                    "check the Modal logs for the real error"
                )
            try:
                with urllib.request.urlopen(
                    f"http://127.0.0.1:{PORT}/health", timeout=5
                ) as resp:
                    if resp.status == 200:
                        return
            except Exception:
                pass
            time.sleep(5)
        raise TimeoutError(
            f"SGLang did not become healthy within {timeout}s startup timeout"
        )
