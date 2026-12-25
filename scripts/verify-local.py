"""Run local integration tests on an isolated Compose project with a temporary database."""
import argparse
import os
import secrets
import subprocess as sp
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SUITE = [
    'backend/test/member.integration.mjs',
    'backend/test/settings.integration.mjs',
    'frontend/scripts/verify.py',
    'frontend/tests/verify_first_light.py',
    'frontend/tests/verify_member.py',
    'frontend/tests/verify_settings.py',
    'frontend/tests/verify_merchant.py',
    'frontend/tests/verify_chapter.py',
    'frontend/tests/verify_harbor.py',
    'frontend/tests/verify_onboarding.py',
    'frontend/tests/verify_battle.py',
    'frontend/tests/verify_rewards.py',
]


def test(duration, only, capture):
    project = 'gk99-test-' + secrets.token_hex(8)
    env = {k: v for k, v in os.environ.items() if not k.startswith(('COMPOSE_', 'GK99_', 'FRONTEND_BASE_URL'))}
    env.update(COMPOSE_PROJECT_NAME=project, GK99_PORT='0', GK99_LOCAL_PASSWORD=secrets.token_hex(24),
               PYTHONUTF8='1', PYTHONOPTIMIZE='0')
    if os.name == 'nt':
        env.setdefault('CHROMIUM_PATH', r'C:\Program Files\Google\Chrome\Application\chrome.exe')
        env.setdefault('PLAYWRIGHT_BROWSERS_PATH', str(ROOT.parent/'Local'/'pw-device-browsers'))
    if not env.get('CHROMIUM_PATH') or not Path(env['CHROMIUM_PATH']).is_file():
        raise RuntimeError('Set CHROMIUM_PATH to the local Chromium executable')

    def compose(*args):
        return sp.check_output(['docker', 'compose', '-p', project, *args],
                               cwd=ROOT, env=env, encoding='utf8').strip()

    with tempfile.TemporaryDirectory(prefix=project) as folder:
        override = Path(folder)/'isolated.yaml'
        # No live volumes. A random loopback port is assigned by Docker.
        override.write_text("""services:
  db:
    volumes: !override
      - type: tmpfs
        target: /var/lib/postgresql
        tmpfs:
          size: 536870912
""", encoding='utf8')
        env['COMPOSE_FILE'] = os.pathsep.join([str(ROOT/'compose.yaml'), str(override)])
        try:
            compose('up', '--build', '--wait', '--wait-timeout', '90', '-d')
            address = compose('port', 'frontend', '8080')
            host, port = address.split(':')
            if host != '127.0.0.1' or not port.isdigit() or port == '3099':
                raise RuntimeError('Expected isolated loopback port')
            db = compose('ps', '-q', 'db')
            if not db or db != sp.check_output(['docker', 'inspect', '-f', '{{.Id}}',
                                               project+'-db-1'], encoding='utf8').strip():
                raise RuntimeError('Wrong test database')
            env['FRONTEND_BASE_URL'] = 'http://'+address
            selected = [p for p in SUITE if not only or Path(p).stem in only]
            for path in selected + (['frontend/tests/verify_duration.py'] if duration else []):
                source = ROOT/path
                if capture and source.stem in ('verify_chapter', 'verify_harbor', 'verify_merchant', 'verify_onboarding', 'verify_battle', 'verify_rewards'):
                    env['GK99_CAPTURE'] = str(capture.resolve()/source.stem)
                else:
                    env.pop('GK99_CAPTURE', None)
                # Legacy scripts pin the Docker URL. Retarget only these disposable test copies.
                script = Path(folder)/source.name
                script.write_bytes(source.read_bytes().replace(b'127.0.0.1:3099', address.encode('ascii')))
                args = ['node'] if source.suffix == '.mjs' else [sys.executable, '-X', 'utf8', '-u']
                print('Running', path, flush=True)
                sp.run([*args, str(script)], cwd=ROOT, env=env, check=True)
        finally:
            compose('down', '--timeout', '5')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--duration', action='store_true', help='Also run a real 25-minute timer')
    parser.add_argument('--only', nargs='+', choices=[Path(p).stem for p in SUITE],
                        help='Run a subset of the isolated tests')
    parser.add_argument('--capture', type=Path, help='Save local test screenshots outside Git')
    args = parser.parse_args()
    if args.capture and args.capture.resolve().is_relative_to(ROOT):
        parser.error('Keep test captures outside the repository')
    test(args.duration, args.only, args.capture)
