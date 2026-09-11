import http.server
import socketserver
import os

PORT = 5173
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

class SPAHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def do_GET(self):
        # Strip query parameters for filesystem path translation
        clean_path = self.path.split('?')[0]
        fs_path = self.translate_path(clean_path)
        
        # SPA Fallback: If route does not point to an existing file and has no file extension, serve index.html
        if not os.path.exists(fs_path) and '.' not in os.path.basename(clean_path):
            self.path = '/index.html'
        else:
            self.path = clean_path
            
        return super().do_GET()

if __name__ == '__main__':
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("", PORT), SPAHandler) as httpd:
        print(f"AgniDrishti SPA Web Server running on port {PORT}")
        httpd.serve_forever()
