#!/usr/bin/env python3
"""เซิร์ฟเวอร์สำหรับเปิดเว็บในเครื่อง (แทน python3 -m http.server)

ส่ง Cache-Control: no-store ทุกไฟล์ เบราว์เซอร์จึงโหลดไฟล์ล่าสุดเสมอหลังแก้เนื้อหา
(http.server ปกติไม่บอกเรื่องแคช เบราว์เซอร์จึงอาจใช้ไฟล์ JavaScript เก่า โดยเฉพาะไฟล์ที่โหลดทีหลัง เช่น ฉากจำลอง 3 มิติ)

วิธีใช้:  python3 serve.py          (พอร์ต 8000)
         python3 serve.py 8001     (เลือกพอร์ตเอง)
"""
import http.server
import os
import sys


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    with http.server.ThreadingHTTPServer(("", port), NoCacheHandler) as httpd:
        print(f"เปิดเว็บที่ http://localhost:{port}  (กด Ctrl+C เพื่อหยุด)")
        httpd.serve_forever()
