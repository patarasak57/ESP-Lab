// =============================================================
// net-sim.js — จำลองแพ็กเก็ต TCP / UDP / DNS สำหรับบทเรียน TCP/IP
// ไม่มีการเชื่อมต่อเครือข่ายจริง: แพ็กเก็ตเป็นเพียงข้อมูลที่หน่วงเวลาและสุ่มให้หายได้
// TCP ใช้แบบส่งทีละก้อนแล้วรอ ACK (stop-and-wait) เพื่อให้เห็นกลไกชัด ไม่ใช่ TCP เต็มรูปแบบ
// =============================================================
const LATENCY = 220;      // ms จริงต่อการเดินทาง 1 ครั้ง
const RTO = 750;          // รอ ACK นานเท่านี้แล้วส่งซ้ำ
const MAX_SYN = 5;
const MAX_DATA = 14;

const DNS_TABLE = {
  "ntfy.sh": "203.0.113.10",
  "broker.hivemq.com": "203.0.113.20",
  "script.google.com": "203.0.113.30",
  "pool.ntp.org": "203.0.113.40",
};

const bytes = (s) => new TextEncoder().encode(s).length;
const clip = (s) => { const t = s.trim(); return t.length > 22 ? `${t.slice(0, 22)}…` : t; };

/**
 * @param o.log(entry)    บันทึกแพ็กเก็ต { from, to, proto, info, lost, retrans }
 * @param o.anim(dir, lost)  แอนิเมชันในฉาก: dir = "in" เข้าบอร์ด, "out" ออกจากบอร์ด
 * @param o.app(ev)       เหตุการณ์ถึงแอปบนมือถือ { type: connecting|open|data|close, text, reason }
 * @param o.udp(m)        ข้อความ UDP ถึงมือถือ { port, text }
 * @param o.canSend()     เครือข่ายพร้อมส่งหรือไม่
 * @param o.boardIp()     IP ของบอร์ด
 */
export function createPacketNet(o) {
  const timers = new Set();
  const listening = new Set();
  let loss = 0, tcp = null;

  const later = (ms, fn) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };

  /** ส่ง 1 แพ็กเก็ต: dir "up" = มือถือ → บอร์ด, "down" = บอร์ด → มือถือ */
  function transmit(dir, proto, info, retrans, onArrive) {
    const lost = !o.canSend() || Math.random() < loss;
    const [from, to] = dir === "up" ? ["มือถือ", "ESP32"] : ["ESP32", "มือถือ"];
    o.log({ from, to, proto, info, lost, retrans });
    o.anim(dir === "up" ? "in" : "out", lost);
    if (!lost && onArrive) later(LATENCY, onArrive);
  }

  const newConn = () => ({
    state: "SYN_SENT", ready: false, accepted: false, inbox: [],
    up: { seq: 1001, expected: 1001, queue: [], busy: false },     // มือถือ → บอร์ด
    down: { seq: 5001, expected: 5001, queue: [], busy: false },   // บอร์ด → มือถือ
  });

  function drop(conn, reason) {
    if (tcp !== conn) return;
    tcp = null;
    o.app({ type: "close", reason });
  }

  function onSyn(conn, ip, port) {
    if (tcp !== conn) return;
    if (ip !== o.boardIp()) return;   // ไม่มีเครื่องนี้ในเครือข่าย จึงไม่มีใครตอบ
    if (!listening.has(port)) {
      transmit("down", "TCP", "[RST,ACK] ไม่มีโปรแกรมรอที่พอร์ตนี้", false, () => drop(conn, `ปฏิเสธการเชื่อมต่อ: ไม่มีโปรแกรมรอที่พอร์ต ${port}`));
      return;
    }
    transmit("down", "TCP", "[SYN,ACK] seq=5000 ack=1001", false, () => {
      if (tcp !== conn) return;
      transmit("up", "TCP", "[ACK] seq=1001 ack=5001", false, () => { if (tcp === conn) conn.ready = true; });
      if (conn.state === "SYN_SENT") {
        conn.state = "ESTABLISHED";
        o.app({ type: "open" });
      }
    });
  }

  function deliver(conn, side, seq, text) {
    const r = conn[side];
    if (seq === r.expected) {     // ซ้ำ = เคยได้รับแล้ว ไม่ส่งต่อให้โปรแกรม แต่ยังตอบ ACK
      r.expected += bytes(text);
      if (side === "up") { conn.ready = true; conn.inbox.push(text); }
      else o.app({ type: "data", text });
    }
  }

  function pump(conn, side) {
    const s = conn[side];
    if (s.busy || !s.queue.length || tcp !== conn) return;
    s.busy = true;
    const text = s.queue[0], seq = s.seq, len = bytes(text);
    const [dir, back] = side === "up" ? ["up", "down"] : ["down", "up"];
    let tries = 0, acked = false;
    const attempt = () => {
      if (tcp !== conn || acked) return;
      if (tries++ >= MAX_DATA) return drop(conn, "การเชื่อมต่อหลุด: ส่งซ้ำจนครบแล้วยังไม่ได้รับ ACK");
      transmit(dir, "TCP", `[PSH,ACK] seq=${seq} len=${len} "${clip(text)}"`, tries > 1, () => {
        if (tcp !== conn) return;
        deliver(conn, side, seq, text);
        transmit(back, "TCP", `[ACK] ack=${s.expected}`, false, () => {
          if (acked || tcp !== conn) return;
          acked = true;
          s.seq += len;
          s.queue.shift();
          s.busy = false;
          pump(conn, side);
        });
      });
      later(RTO, attempt);
    };
    attempt();
  }

  return {
    setLoss(v) { loss = Math.max(0, Math.min(1, v)); },
    reset() {
      timers.forEach(clearTimeout);
      timers.clear();
      listening.clear();
      tcp = null;
    },

    // ---------- ฝั่งบอร์ด ----------
    listen(port) { listening.add(port); },
    accept() {
      if (!tcp || !tcp.ready || tcp.accepted) return false;
      tcp.accepted = true;
      return true;
    },
    connected: () => !!tcp?.accepted,
    available: () => (tcp?.accepted ? tcp.inbox.length : 0),
    read: () => (tcp?.inbox.shift() ?? "").trim(),
    write(text) {
      if (!tcp?.accepted) return 0;
      tcp.down.queue.push(text);
      pump(tcp, "down");
      return bytes(text);
    },
    stop() {
      if (!tcp?.accepted) return;
      const conn = tcp;
      transmit("down", "TCP", "[FIN,ACK] บอร์ดปิดการเชื่อมต่อ", false);
      drop(conn, "บอร์ดปิดการเชื่อมต่อ");
    },
    udpSend(port, text) {
      transmit("down", "UDP", `:${port} len=${bytes(text)} "${clip(text)}"`, false, () => o.udp({ port, text }));
    },
    /** แปลงชื่อโดเมนเป็น IP คืน null ถ้าไม่พบหรือเครือข่ายล่ม */
    dns(host) {
      const up = o.canSend();
      o.log({ from: "ESP32", to: "DNS", proto: "DNS", info: `ถาม: ${host} คือ IP อะไร`, lost: !up, retrans: false });
      o.anim("out", !up);
      if (!up) return null;
      const ip = DNS_TABLE[host] ?? null;
      later(LATENCY, () => {
        o.log({ from: "DNS", to: "ESP32", proto: "DNS", info: ip ? `ตอบ: ${host} = ${ip}` : `ตอบ: ไม่พบ ${host}`, lost: false, retrans: false });
        o.anim("in", false);
      });
      return ip;
    },

    // ---------- ฝั่งแอปบนมือถือ ----------
    appConnect(ip, port) {
      if (tcp) return;
      const conn = (tcp = newConn());
      o.app({ type: "connecting" });
      let tries = 0;
      const trySyn = () => {
        if (tcp !== conn || conn.state !== "SYN_SENT") return;
        if (tries++ >= MAX_SYN) return drop(conn, `หมดเวลา: ไม่มีคำตอบจาก ${ip}:${port}`);
        transmit("up", "TCP", "[SYN] seq=1000", tries > 1, () => onSyn(conn, ip, port));
        later(RTO, trySyn);
      };
      trySyn();
    },
    appSend(text) {
      if (tcp?.state !== "ESTABLISHED") return false;
      tcp.up.queue.push(text);
      pump(tcp, "up");
      return true;
    },
    appClose() {
      if (!tcp) return;
      const conn = tcp;
      transmit("up", "TCP", "[FIN,ACK] มือถือปิดการเชื่อมต่อ", false);
      drop(conn, "ปิดการเชื่อมต่อแล้ว");
    },
  };
}
