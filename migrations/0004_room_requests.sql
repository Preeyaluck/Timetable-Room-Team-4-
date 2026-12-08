-- Cloudflare D1 Schema Migration: 0004_room_requests.sql
-- Adds persistent storage for student room booking requests and staff approval workflow

CREATE TABLE IF NOT EXISTS room_requests (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    student_name TEXT NOT NULL,
    department TEXT,
    room_id TEXT NOT NULL,
    day_of_week TEXT NOT NULL CHECK(day_of_week IN ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')),
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    purpose TEXT NOT NULL,
    attendees INTEGER NOT NULL DEFAULT 1 CHECK(attendees > 0),
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected')),
    reject_reason TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    CHECK(start_time < end_time)
);

CREATE INDEX IF NOT EXISTS idx_room_requests_student ON room_requests(student_id);
CREATE INDEX IF NOT EXISTS idx_room_requests_status ON room_requests(status);

-- Initial Seed Room Requests matching UI workflow
INSERT OR IGNORE INTO room_requests (
    id, student_id, student_name, department, room_id, day_of_week, start_time, end_time, purpose, attendees, status, reject_reason, created_at
) VALUES
(
    'req_001',
    '69010042',
    'ณัฐวุฒิ ใจดี',
    'วิทยาการคอมพิวเตอร์',
    'rm_sc303',
    'Wednesday',
    '10:00',
    '12:00',
    'ติวสอบกลางภาควิชาโครงสร้างข้อมูล (CS201)',
    15,
    'pending',
    NULL,
    'วันนี้ 09:15 น.'
),
(
    'req_002',
    '6731503021',
    'Miss Preeyaluk Moolpom',
    'Software Engineering',
    'rm_sc302',
    'Tuesday',
    '13:00',
    '15:00',
    'สัมมนาและนำเสนอโครงงานพัฒนาเว็บกลุ่มย่อย',
    20,
    'approved',
    NULL,
    'เมื่อวาน 14:30 น.'
),
(
    'req_003',
    '65010042',
    'Somchai Prasert (Team 03)',
    'Software Engineering',
    'rm_sc301',
    'Monday',
    '09:00',
    '11:00',
    'กิจกรรมชุมนุมเทคโนโลยีและคอมพิวเตอร์',
    45,
    'rejected',
    'ห้อง SC301 มีคาบเรียน CS201 ประจำอยู่แล้วในวันและเวลาดังกล่าว',
    'เมื่อวาน 11:20 น.'
);

