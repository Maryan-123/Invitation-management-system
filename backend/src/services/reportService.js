const db = require('../config/database');

const ReportService = {
  async getEventsList(status = 'all') {
    let query = `
      SELECT id, event_name, event_date, location,
        CASE 
          WHEN event_date < CURRENT_TIMESTAMP THEN 'finished'
          ELSE status
        END as status
      FROM events
    `;
    const params = [];
    if (status && status !== 'all') {
      query = `
        SELECT * FROM (${query}) computed_events
        WHERE LOWER(status) = LOWER($1)
        ORDER BY event_date DESC
      `;
      params.push(status);
    } else {
      query += ` ORDER BY event_date DESC`;
    }

    const result = await db.query(query, params);
    return result.rows;
  },

  async getEventStatuses() {
    const result = await db.query(`
      SELECT DISTINCT 
        CASE 
          WHEN event_date < CURRENT_TIMESTAMP THEN 'finished'
          ELSE status
        END as status
      FROM events
      WHERE status IS NOT NULL AND TRIM(status) <> ''
      ORDER BY status ASC
    `);
    return result.rows.map(r => r.status);
  },

  async getEventReport(eventId) {
    const eventRes = await db.query(`
      SELECT *,
        CASE 
          WHEN event_date < CURRENT_TIMESTAMP THEN 'finished'
          ELSE status
        END as status
      FROM events WHERE id = $1
    `, [eventId]);
    if (eventRes.rowCount === 0) {
      const error = new Error('Event not found');
      error.statusCode = 404;
      throw error;
    }

    const [
      metricsRes,
      participantBreakdownRes,
      participantsRes,
      invitationsRes,
      attendedRes,
      notAttendedRes,
      seatGroupDistributionRes,
      hourlyCheckinsRes
    ] = await Promise.all([
      db.query(`
        WITH participant_counts AS (
          SELECT
            COUNT(*)::int AS total_participants,
            COUNT(*) FILTER (WHERE ep.status = 'eligible')::int AS eligible_participants
          FROM event_participants ep
          WHERE ep.event_id = $1
        ),
        invitation_counts AS (
          SELECT
            COALESCE(SUM(i.quantity), 0)::int AS total_invitations_generated,
            COALESCE(SUM(i.quantity) FILTER (WHERE i.comm_status = 'SENT'), 0)::int AS total_invitations_sent,
            COALESCE(SUM(i.quantity) FILTER (WHERE COALESCE(i.comm_status, 'PENDING') <> 'SENT'), 0)::int AS total_invitations_not_sent
          FROM invitations i
          WHERE i.event_id = $1
        ),
        attendance_counts AS (
          SELECT
            COUNT(DISTINCT ar.participant_id)::int AS total_attended,
            COUNT(DISTINCT ar.participant_id) FILTER (WHERE pt.table_name = 'students')::int AS total_graduates_attended,
            COUNT(DISTINCT ar.participant_id) FILTER (
              WHERE pt.table_name = 'guests' AND LOWER(pt.type_name) NOT LIKE '%vip%'
            )::int AS total_guests_attended,
            COUNT(DISTINCT ar.participant_id) FILTER (
              WHERE pt.table_name = 'guests' AND LOWER(pt.type_name) LIKE '%vip%'
            )::int AS total_vip_guests_attended
          FROM attendance_records ar
          JOIN event_participants ep ON ep.eventparticipant_id = ar.participant_id
          JOIN people_types pt ON pt.id = ep.type_id
          WHERE ar.event_id = $1
        )
        SELECT
          pc.total_participants,
          pc.eligible_participants,
          ic.total_invitations_generated,
          ic.total_invitations_sent,
          ic.total_invitations_not_sent,
          ac.total_attended,
          ac.total_graduates_attended,
          ac.total_guests_attended,
          ac.total_vip_guests_attended,
          GREATEST(pc.eligible_participants - ac.total_attended, 0)::int AS total_not_attended
        FROM participant_counts pc
        CROSS JOIN invitation_counts ic
        CROSS JOIN attendance_counts ac
      `, [eventId]),
      db.query(`
        SELECT
          pt.type_name,
          COUNT(ep.eventparticipant_id)::int AS count,
          COUNT(ep.eventparticipant_id) FILTER (WHERE ep.status = 'eligible')::int AS eligible_count,
          COUNT(ep.eventparticipant_id) FILTER (WHERE ep.status <> 'eligible')::int AS not_eligible_count
        FROM people_types pt
        LEFT JOIN event_participants ep ON ep.type_id = pt.id AND ep.event_id = $1
        GROUP BY pt.id, pt.type_name
        HAVING COUNT(ep.eventparticipant_id) > 0
        ORDER BY pt.type_name ASC
      `, [eventId]),
      db.query(`
        SELECT
          ep.eventparticipant_id,
          ep.user_id AS participant_ref,
          ep.status AS participant_status,
          ep.reason AS status_reason,
          pt.type_name AS participant_type,
          COALESCE(s.full_name, g.guest_name, ep.user_id) AS full_name,
          COALESCE(s.email, g.email) AS email,
          COALESCE(s.phone, g.phone) AS phone,
          COALESCE(inv_seat.zone, inv_group.name, assigned_group.name) AS seat_group,
          inv_seat.seat_number,
          CASE WHEN ar.id IS NULL THEN 'NOT_ATTENDED' ELSE ar.attendance_status END AS attendance_status,
          ar.scanned_at
        FROM event_participants ep
        JOIN people_types pt ON pt.id = ep.type_id
        LEFT JOIN students s ON pt.table_name = 'students' AND s.student_id = ep.user_id
        LEFT JOIN guests g ON pt.table_name = 'guests' AND g.guest_id = ep.guest_ref_id
        LEFT JOIN LATERAL (
          SELECT i.*
          FROM invitations i
          WHERE i.eventparticipant_id = ep.eventparticipant_id
            AND i.event_id = ep.event_id
          ORDER BY i.created_at DESC NULLS LAST
          LIMIT 1
        ) latest_invitation ON TRUE
        LEFT JOIN seats inv_seat ON inv_seat.id = latest_invitation.seat_id
        LEFT JOIN seat_groups inv_group ON inv_group.id = latest_invitation.seat_group_id
        LEFT JOIN LATERAL (
          SELECT sa.seat_group_id
          FROM seat_assignments sa
          WHERE sa.event_id = ep.event_id
            AND sa.eventparticipant_id = ep.eventparticipant_id
          ORDER BY sa.created_at DESC NULLS LAST
          LIMIT 1
        ) assigned_seat ON TRUE
        LEFT JOIN seat_groups assigned_group ON assigned_group.id = assigned_seat.seat_group_id
        LEFT JOIN attendance_records ar ON ar.event_id = ep.event_id AND ar.participant_id = ep.eventparticipant_id
        WHERE ep.event_id = $1
        ORDER BY COALESCE(s.full_name, g.guest_name, ep.user_id) ASC
      `, [eventId]),
      db.query(`
        SELECT
          i.id,
          i.eventparticipant_id,
          i.quantity,
          i.status,
          i.comm_status,
          i.created_at,
          pt.type_name AS participant_type,
          COALESCE(s.full_name, g.guest_name, ep.user_id) AS full_name,
          COALESCE(s.email, g.email) AS email,
          COALESCE(inv_seat.zone, inv_group.name, assigned_group.name) AS seat_group,
          inv_seat.seat_number
        FROM invitations i
        JOIN event_participants ep ON ep.eventparticipant_id = i.eventparticipant_id
        JOIN people_types pt ON pt.id = ep.type_id
        LEFT JOIN students s ON pt.table_name = 'students' AND s.student_id = ep.user_id
        LEFT JOIN guests g ON pt.table_name = 'guests' AND g.guest_id = ep.guest_ref_id
        LEFT JOIN seats inv_seat ON inv_seat.id = i.seat_id
        LEFT JOIN seat_groups inv_group ON inv_group.id = i.seat_group_id
        LEFT JOIN LATERAL (
          SELECT sa.seat_group_id
          FROM seat_assignments sa
          WHERE sa.event_id = ep.event_id
            AND sa.eventparticipant_id = ep.eventparticipant_id
          ORDER BY sa.created_at DESC NULLS LAST
          LIMIT 1
        ) assigned_seat ON TRUE
        LEFT JOIN seat_groups assigned_group ON assigned_group.id = assigned_seat.seat_group_id
        WHERE i.event_id = $1
        ORDER BY i.created_at DESC NULLS LAST
      `, [eventId]),
      db.query(`
        SELECT
          ar.id AS attendance_id,
          ar.participant_id AS eventparticipant_id,
          ar.invitation_id,
          ar.scanned_at,
          ar.attendance_status,
          pt.type_name AS participant_type,
          COALESCE(s.full_name, g.guest_name, ep.user_id) AS full_name,
          COALESCE(s.email, g.email) AS email,
          COALESCE(s.phone, g.phone) AS phone,
          COALESCE(inv_seat.zone, inv_group.name, assigned_group.name) AS seat_group,
          inv_seat.seat_number
        FROM attendance_records ar
        JOIN event_participants ep ON ep.eventparticipant_id = ar.participant_id
        JOIN people_types pt ON pt.id = ep.type_id
        LEFT JOIN invitations i ON i.id = ar.invitation_id
        LEFT JOIN students s ON pt.table_name = 'students' AND s.student_id = ep.user_id
        LEFT JOIN guests g ON pt.table_name = 'guests' AND g.guest_id = ep.guest_ref_id
        LEFT JOIN seats inv_seat ON inv_seat.id = i.seat_id
        LEFT JOIN seat_groups inv_group ON inv_group.id = i.seat_group_id
        LEFT JOIN LATERAL (
          SELECT sa.seat_group_id
          FROM seat_assignments sa
          WHERE sa.event_id = ep.event_id
            AND sa.eventparticipant_id = ep.eventparticipant_id
          ORDER BY sa.created_at DESC NULLS LAST
          LIMIT 1
        ) assigned_seat ON TRUE
        LEFT JOIN seat_groups assigned_group ON assigned_group.id = assigned_seat.seat_group_id
        WHERE ar.event_id = $1
        ORDER BY ar.scanned_at DESC
      `, [eventId]),
      db.query(`
        SELECT
          ep.eventparticipant_id,
          ep.user_id AS participant_ref,
          pt.type_name AS participant_type,
          COALESCE(s.full_name, g.guest_name, ep.user_id) AS full_name,
          COALESCE(s.email, g.email) AS email,
          COALESCE(s.phone, g.phone) AS phone,
          COALESCE(inv_seat.zone, inv_group.name, assigned_group.name) AS seat_group,
          inv_seat.seat_number,
          latest_invitation.status AS invitation_status,
          latest_invitation.comm_status
        FROM event_participants ep
        JOIN people_types pt ON pt.id = ep.type_id
        LEFT JOIN students s ON pt.table_name = 'students' AND s.student_id = ep.user_id
        LEFT JOIN guests g ON pt.table_name = 'guests' AND g.guest_id = ep.guest_ref_id
        LEFT JOIN LATERAL (
          SELECT i.*
          FROM invitations i
          WHERE i.eventparticipant_id = ep.eventparticipant_id
            AND i.event_id = ep.event_id
          ORDER BY i.created_at DESC NULLS LAST
          LIMIT 1
        ) latest_invitation ON TRUE
        LEFT JOIN seats inv_seat ON inv_seat.id = latest_invitation.seat_id
        LEFT JOIN seat_groups inv_group ON inv_group.id = latest_invitation.seat_group_id
        LEFT JOIN LATERAL (
          SELECT sa.seat_group_id
          FROM seat_assignments sa
          WHERE sa.event_id = ep.event_id
            AND sa.eventparticipant_id = ep.eventparticipant_id
          ORDER BY sa.created_at DESC NULLS LAST
          LIMIT 1
        ) assigned_seat ON TRUE
        LEFT JOIN seat_groups assigned_group ON assigned_group.id = assigned_seat.seat_group_id
        LEFT JOIN attendance_records ar ON ar.event_id = ep.event_id AND ar.participant_id = ep.eventparticipant_id
        WHERE ep.event_id = $1 AND ar.id IS NULL
        ORDER BY COALESCE(s.full_name, g.guest_name, ep.user_id) ASC
      `, [eventId]),
      db.query(`
        SELECT
          COALESCE(sg.name, 'General / Unassigned') AS group_name,
          COUNT(ep.eventparticipant_id)::int AS total_assigned,
          COUNT(ar.id)::int AS total_attended
        FROM event_participants ep
        LEFT JOIN seat_assignments sa ON sa.event_id = ep.event_id AND sa.eventparticipant_id = ep.eventparticipant_id
        LEFT JOIN seat_groups sg ON sg.id = sa.seat_group_id
        LEFT JOIN attendance_records ar ON ar.event_id = ep.event_id AND ar.participant_id = ep.eventparticipant_id
        WHERE ep.event_id = $1
        GROUP BY sg.id, sg.name
        ORDER BY total_assigned DESC
      `, [eventId]),
      db.query(`
        SELECT
          TO_CHAR(scanned_at, 'YYYY-MM-DD HH24:00') AS time_slot,
          COUNT(*)::int AS checkins
        FROM attendance_records
        WHERE event_id = $1
        GROUP BY TO_CHAR(scanned_at, 'YYYY-MM-DD HH24:00')
        ORDER BY time_slot ASC
      `, [eventId])
    ]);

    const event = eventRes.rows[0];
    const metrics = metricsRes.rows[0] || {};
    const totalParticipants = Number(metrics.total_participants || 0);
    const totalAttended = Number(metrics.total_attended || 0);
    const totalNotAttended = Number(metrics.total_not_attended || 0);

    return {
      event,
      summary: {
        id: event.id,
        name: event.event_name,
        date: event.event_date,
        location: event.location,
        capacity: event.max_capacity,
        total_participants: totalParticipants,
        total_invitations: Number(metrics.total_invitations_generated || 0),
        total_invitations_generated: Number(metrics.total_invitations_generated || 0),
        total_invitations_sent: Number(metrics.total_invitations_sent || 0),
        total_invitations_not_sent: Number(metrics.total_invitations_not_sent || 0),
        total_attended: totalAttended,
        total_graduates_attended: Number(metrics.total_graduates_attended || 0),
        total_guests_attended: Number(metrics.total_guests_attended || 0),
        total_vip_guests_attended: Number(metrics.total_vip_guests_attended || 0),
        total_not_attended: totalNotAttended,
        attendance_percentage: totalParticipants > 0 ? Math.round((totalAttended / totalParticipants) * 100) : 0
      },
      participant_breakdown: participantBreakdownRes.rows,
      attendance_analysis: {
        attended: totalAttended,
        absent: totalNotAttended,
        percentage: totalParticipants > 0 ? Math.round((totalAttended / totalParticipants) * 100) : 0,
        graduates_attended: Number(metrics.total_graduates_attended || 0),
        guests_attended: Number(metrics.total_guests_attended || 0),
        vip_guests_attended: Number(metrics.total_vip_guests_attended || 0)
      },
      invitation_analysis: {
        generated: Number(metrics.total_invitations_generated || 0),
        sent: Number(metrics.total_invitations_sent || 0),
        not_sent: Number(metrics.total_invitations_not_sent || 0)
      },
      charts: {
        participant_type_pie: participantBreakdownRes.rows.map(r => ({ name: r.type_name, value: Number(r.count || 0) })),
        seat_group_bar: seatGroupDistributionRes.rows.map(r => ({ name: r.group_name, Assigned: Number(r.total_assigned || 0), Attended: Number(r.total_attended || 0) })),
        checkin_timeline_line: hourlyCheckinsRes.rows.map(r => ({ time: r.time_slot, Checkins: Number(r.checkins || 0) }))
      },
      lists: {
        participants: participantsRes.rows,
        invitations: invitationsRes.rows,
        attended: attendedRes.rows,
        absent: notAttendedRes.rows
      }
    };
  }
};

module.exports = ReportService;
