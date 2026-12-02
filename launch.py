"""One-click launcher: starts SalesPilot (Streamlit) and opens it in your DEFAULT EXTERNAL BROWSER.

    python launch.py            (or:  python streamlit_app.py)

Why this exists: the old .streamlit/config.toml had `headless = true`, which tells Streamlit never to open a browser.
Here we start the server, wait until it really answers, and only then open the browser, so you never see a
"site can't be reached" page.   Options (environment variables):  PORT=8501   NO_BROWSER=1   HOST=0.0.0.0
"""
import os
import socket
import subprocess
import sys
import threading
import time
import urllib.request
import webbrowser

HERE = os.path.dirname(os.path.abspath(__file__))


def free_port(preferred):
    for port in [preferred] + list(range(preferred + 1, preferred + 30)):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 0)
            if s.connect_ex(("127.0.0.1", port)) != 0:      # nothing is listening there
                return port
    return preferred


def lan_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


def wait_until_up(port, proc, timeout=60):
    url = f"http://127.0.0.1:{port}/_stcore/health"
    end = time.time() + timeout
    while time.time() < end and proc.poll() is None:
        try:
            with urllib.request.urlopen(url, timeout=1.5) as r:
                if r.status == 200:
                    return True
        except Exception:  # not ready yet
            time.sleep(.4)
    return False


def open_browser(url):
    """Open the system default browser (Chrome, Edge, Safari, Firefox...), not an embedded preview."""
    try:
        if not webbrowser.open(url, new=2):
            raise RuntimeError("webbrowser.open returned False")
    except Exception:
        if sys.platform.startswith("win"):
            os.startfile(url)  # type: ignore[attr-defined]
        elif sys.platform == "darwin":
            subprocess.Popen(["open", url])
        else:
            subprocess.Popen(["xdg-open", url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def main():
    try:
        import streamlit  # noqa: F401
    except ImportError:
        print("\n  Streamlit is not installed yet. Run:  pip install -r requirements.txt\n")
        sys.exit(1)
    port = free_port(int(os.getenv("PORT", "8501")))
    host = os.getenv("HOST", "0.0.0.0")
    env = dict(os.environ, STREAMLIT_BROWSER_GATHER_USAGE_STATS="false", STREAMLIT_SERVER_HEADLESS="true")   # we open the browser ourselves
    cmd = [sys.executable, "-m", "streamlit", "run", os.path.join(HERE, "streamlit_app.py"),
           "--server.port", str(port), "--server.address", host]
    print(f"\n  SalesPilot is starting...\n  On this PC : http://localhost:{port}\n  On a phone : http://{lan_ip()}:{port}   (same Wi-Fi)\n")
    proc = subprocess.Popen(cmd, cwd=HERE, env=env)
    if not os.getenv("NO_BROWSER"):
        def go():
            if wait_until_up(port, proc):
                open_browser(f"http://localhost:{port}")
                print("  Opened in your browser. Press Ctrl+C here to stop.\n")
            else:
                print("  The server did not start - see the messages above.")
        threading.Thread(target=go, daemon=True).start()
    try:
        sys.exit(proc.wait())
    except KeyboardInterrupt:
        proc.terminate()
        try:
            proc.wait(5)
        except subprocess.TimeoutExpired:
            proc.kill()


if __name__ == "__main__":
    main()
