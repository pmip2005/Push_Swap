#!/usr/bin/env python3
"""servir.py - opens the site in the browser with a small local server.

The site also works with a double click on index.html; the server is
useful when the browser blocks local files, to copy links (the clipboard
needs http) and to open the site on a phone.

Use:
  python3 servir.py              only this computer (http://localhost:8000)
  python3 servir.py 9000         other port
  python3 servir.py --rede       also the phone, on the same Wi-Fi
"""
import functools
import http.server
import os
import socket
import sys
import threading
import webbrowser

ROOT = os.path.dirname(os.path.abspath(__file__))


class Handler(http.server.SimpleHTTPRequestHandler):
    """Serves the files with no cache, so a change is seen at once."""

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, fmt, *args):
        pass


def local_ip():
    """IP of this computer on the Wi-Fi (no packet is sent)."""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(('10.255.255.255', 1))
        return s.getsockname()[0]
    except OSError:
        return None
    finally:
        s.close()


def main():
    args = sys.argv[1:]
    network = '--rede' in args or '--network' in args
    ports = [a for a in args if a.isdigit()]
    port = int(ports[0]) if ports else 8000
    host = '0.0.0.0' if network else '127.0.0.1'
    handler = functools.partial(Handler, directory=ROOT)
    server = http.server.ThreadingHTTPServer((host, port), handler)
    url = 'http://localhost:%d/' % port
    print('push_swap explicado: ' + url + '  (Ctrl+C to stop)')
    if network:
        ip = local_ip()
        if ip:
            print('On the phone (same Wi-Fi): http://%s:%d/' % (ip, port))
        print('Warning: any device on this network can open the site now.')
    threading.Timer(0.5, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nbye')
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
