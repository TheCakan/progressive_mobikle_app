#!/usr/bin/env python3
"""
HTTPS Server for Work Logger PWA
"""

import http.server
import ssl
import socketserver
import os

PORT = 8443
CERT_FILE = "localhost+3.pem"
KEY_FILE = "localhost+3-key.pem"

def start_server():
    if not os.path.exists(CERT_FILE) or not os.path.exists(KEY_FILE):
        print("SSL certificates not found!")
        print("Run: mkcert localhost 127.0.0.1 ::1 YOUR_IP")
        return
    
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    
    handler = http.server.SimpleHTTPRequestHandler
    
    with socketserver.TCPServer(("", PORT), handler) as httpd:
        context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        context.load_cert_chain(CERT_FILE, KEY_FILE)
        httpd.socket = context.wrap_socket(httpd.socket, server_side=True)
        
        print("")
        print("HTTPS Server started!")
        print(f"Local:   https://localhost:{PORT}")
        print(f"Network: https://YOUR_IP:{PORT}")
        print("")
        print("Android Emulator: https://10.0.2.2:8443")
        print("")
        print("Press Ctrl+C to stop")
        print("")
        
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n\nServer stopped")

if __name__ == "__main__":
    start_server()

