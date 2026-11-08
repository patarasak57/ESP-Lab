// โหลดแบบ blocking ใน <head> เพื่อกันหน้าจอกะพริบสีตอนเปิดหน้า
(function () {
  try {
    var t = localStorage.getItem("esp32lab.theme");
    if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t);
  } catch (e) { /* localStorage ใช้ไม่ได้ ก็ใช้ค่าตามระบบ */ }
})();

// เตือนเมื่อเปิดไฟล์ตรง ๆ (file://) ซึ่ง ES Modules ใช้ไม่ได้
if (location.protocol === "file:") {
  document.addEventListener("DOMContentLoaded", function () {
    var d = document.createElement("div");
    d.setAttribute("role", "alert");
    d.style.cssText = "position:fixed;inset:auto 12px 12px 12px;z-index:999;padding:14px 16px;border-radius:12px;background:#b42318;color:#fff;font:15px/1.6 system-ui,sans-serif";
    d.innerHTML = "⚠️ ต้องเปิดผ่านเว็บเซิร์ฟเวอร์: เปิด Terminal ในโฟลเดอร์โปรเจกต์ แล้วพิมพ์ <code>python -m http.server 8000</code> จากนั้นเข้า <b>http://localhost:8000</b>";
    document.body.appendChild(d);
  });
}

// เตือนเมื่อเบราว์เซอร์เก่าเกินไปสำหรับฉาก 3 มิติ (ต้องรองรับ import map: Chrome/Edge 89+, Safari 16.4+, Firefox 108+)
document.addEventListener("DOMContentLoaded", function () {
  if (!document.querySelector('script[type="importmap"]')) return;
  var ok = typeof HTMLScriptElement !== "undefined" && HTMLScriptElement.supports && HTMLScriptElement.supports("importmap");
  if (ok) return;
  var d = document.createElement("div");
  d.setAttribute("role", "alert");
  d.style.cssText = "margin:12px 16px;padding:12px 16px;border-radius:12px;background:#fbecd2;color:#5a3a00;font:15px/1.6 system-ui,sans-serif";
  d.innerHTML = "⚠️ เบราว์เซอร์นี้เก่าเกินไปสำหรับส่วน 3 มิติ กรุณาอัปเดตเป็น Chrome / Edge รุ่นล่าสุด หรือ Safari 16.4 ขึ้นไป (iOS 16.4+) เนื้อหาส่วนอื่นยังอ่านได้ตามปกติ";
  var main = document.querySelector("main");
  if (main) main.insertBefore(d, main.firstChild);
});
