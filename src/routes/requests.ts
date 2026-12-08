import { Hono } from 'hono';
import { Bindings, D1Database } from '../types';

const requests = new Hono<{ Bindings: Bindings }>();

const getDb = (c: any): D1Database => c.env.DB || c.env.timetable_room_db;

// GET /api/requests - List room booking requests
requests.get('/', async (c) => {
  const db = getDb(c);
  const { student_id, status } = c.req.query();

  let query = 'SELECT * FROM room_requests WHERE 1=1';
  const params: any[] = [];

  if (student_id) {
    query += ' AND student_id = ?';
    params.push(student_id);
  }
  if (status) {
    query += ' AND status = ?';
    params.push(status);
  }

  query += ' ORDER BY rowid DESC';

  try {
    const { results } = await db.prepare(query).bind(...params).all();
    return c.json({ success: true, count: results.length, data: results });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// POST /api/requests - Submit a new student room booking request
requests.post('/', async (c) => {
  const db = getDb(c);
  const body = await c.req.json<{
    id?: string;
    student_id: string;
    student_name: string;
    department?: string;
    room_id: string;
    day_of_week: string;
    start_time: string;
    end_time: string;
    purpose: string;
    attendees?: number;
    created_at?: string;
  }>();

  if (
    !body.student_id ||
    !body.student_name ||
    !body.room_id ||
    !body.day_of_week ||
    !body.start_time ||
    !body.end_time ||
    !body.purpose
  ) {
    return c.json({ success: false, error: 'Missing required room request fields.' }, 400);
  }

  if (body.start_time >= body.end_time) {
    return c.json(
      { success: false, error: 'start_time must be earlier than end_time.' },
      400
    );
  }

  const id = body.id || `req_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const attendees = Number(body.attendees) > 0 ? Number(body.attendees) : 1;
  const createdAt = body.created_at || new Date().toISOString();

  try {
    await db
      .prepare(
        `INSERT INTO room_requests (
          id, student_id, student_name, department, room_id, day_of_week,
          start_time, end_time, purpose, attendees, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
      )
      .bind(
        id,
        body.student_id,
        body.student_name,
        body.department || null,
        body.room_id,
        body.day_of_week,
        body.start_time,
        body.end_time,
        body.purpose,
        attendees,
        createdAt
      )
      .run();

    const created = await db.prepare('SELECT * FROM room_requests WHERE id = ?').bind(id).first();
    return c.json({ success: true, message: 'Room request submitted successfully.', data: created }, 201);
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// PATCH /api/requests/:id - Staff approve or reject a room request
requests.patch('/:id', async (c) => {
  const db = getDb(c);
  const id = c.req.param('id');
  const body = await c.req.json<{
    status: 'approved' | 'rejected' | 'pending';
    reject_reason?: string;
  }>();

  if (!body.status || !['pending', 'approved', 'rejected'].includes(body.status)) {
    return c.json({ success: false, error: "Invalid status. Expected 'pending', 'approved', or 'rejected'." }, 400);
  }

  const existing = await db.prepare('SELECT * FROM room_requests WHERE id = ?').bind(id).first();
  if (!existing) {
    return c.json({ success: false, error: 'Room request not found' }, 404);
  }

  const rejectReason = body.status === 'rejected' ? body.reject_reason || 'ไม่สามารถจัดสรรห้องได้ตามช่วงเวลาที่ขอ' : null;

  try {
    await db
      .prepare('UPDATE room_requests SET status = ?, reject_reason = ? WHERE id = ?')
      .bind(body.status, rejectReason, id)
      .run();

    const updated = await db.prepare('SELECT * FROM room_requests WHERE id = ?').bind(id).first();
    return c.json({ success: true, message: `Room request ${body.status}.`, data: updated });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

export default requests;

