"""User-local tools configuration; contains no machine paths or credentials."""
import json
import os
import shutil
from pathlib import Path

DEFAULT_MACOS_PATHS = ['/opt/homebrew/bin', '/usr/local/bin']


def ensure_dir(path):
    """Idempotent even when a host maps EEXIST to PermissionError."""
    path = Path(path)
    if path.is_dir(): return
    try: path.mkdir(parents=True, exist_ok=True)
    except OSError:
        if not path.is_dir(): raise


def config_dir():
    return Path(os.environ.get('COURSE_CONFIG_DIR', str(Path(os.environ.get('XDG_CONFIG_HOME', str(Path.home() / '.config'))) / 'corporate-training-motion'))).expanduser()


def tools():
    p = config_dir() / 'tools.json'
    data = json.loads(p.read_text()) if p.is_file() else {}
    return {k: os.path.expandvars(os.path.expanduser(v)) if isinstance(v, str) else v for k, v in data.items()}


def ensure_macos_path(extra_paths=None):
    """Ensure Homebrew and common macOS tool directories are on PATH even in non-login shells."""
    current = [p for p in os.environ.get('PATH', '').split(os.pathsep) if p]
    candidates = []
    if extra_paths:
        candidates.extend(str(p) for p in extra_paths if p)
    candidates.extend(current)
    for d in DEFAULT_MACOS_PATHS:
        if Path(d).is_dir():
            candidates.append(d)
    os.environ['PATH'] = os.pathsep.join(dict.fromkeys(candidates))
    return os.environ['PATH']


def resolve_binary(name, tool_key=None):
    """Resolve an executable using tools.json first, then PATH (including Homebrew fallback)."""
    ensure_macos_path()
    data = tools()
    key = tool_key or name
    configured = data.get(key)
    if configured and Path(configured).is_file():
        return str(configured)
    found = shutil.which(name)
    if found:
        return found
    for d in DEFAULT_MACOS_PATHS:
        cand = Path(d) / name
        if cand.is_file():
            return str(cand)
    return name


def check_runtime_health(require_tts=False):
    """Return structured diagnostics for tools.json, voice.json, and core binaries."""
    ensure_macos_path()
    cfg = config_dir()
    tools_path = cfg / 'tools.json'
    voice_path = cfg / 'voice.json'
    warnings = []
    binaries = {}
    for b in ('python3', 'node', 'ffmpeg', 'ffprobe', 'pdftotext', 'pdftoppm'):
        resolved = shutil.which(b)
        binaries[b] = resolved or None
    if not tools_path.is_file():
        warnings.append(f'tools.json not found at {tools_path} (using auto-detected Homebrew/system PATH)')
    if require_tts and not voice_path.is_file():
        warnings.append(f'voice.json not found at {voice_path}; configure Qwen3-TTS voice/ref_audio or pass --ref-audio')
    return {
        'config_dir': str(cfg),
        'tools_json_exists': tools_path.is_file(),
        'voice_json_exists': voice_path.is_file(),
        'binaries': binaries,
        'warnings': warnings,
    }


def activate():
    data = tools()
    parents = []
    for key in ['python', 'node', 'ffmpeg', 'ffprobe', 'pdftotext', 'pdftoppm']:
        value = data.get(key)
        if value and Path(value).is_absolute():
            parents.append(str(Path(value).parent))
    ensure_macos_path(parents)
    if data.get('node_modules'):
        os.environ.setdefault('NODE_PATH', data['node_modules'])
    if data.get('browser_path'):
        os.environ.setdefault('PLAYWRIGHT_BROWSERS_PATH', data['browser_path'])
    os.environ.setdefault('PYTHONDONTWRITEBYTECODE', '1')
    return data


def browser_options():
    channel = os.environ.get('COURSE_BROWSER_CHANNEL', tools().get('browser_channel', 'chrome'))
    if channel == 'chromium': return {}
    if channel not in ['chrome', 'msedge']: raise ValueError('browser_channel must be chromium, chrome or msedge')
    return dict(channel=channel)
