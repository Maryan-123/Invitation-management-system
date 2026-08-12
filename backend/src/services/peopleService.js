const db = require('../config/database');
const fs = require('fs');
const xlsx = require('xlsx');
const EventModel = require('../models/eventModel');
const InvitationService = require('./invitationService');
const InvitationEmailService = require('./invitationEmailService');

const PeopleService = {
  async _getPeopleTypeMeta({ typeId, typeName, tableName } = {}, client = db) {
    const conditions = [];
    const params = [];

    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (typeId && uuidPattern.test(String(typeId))) {
      params.push(typeId);
      conditions.push(`id = $${params.length}`);
    }
    if (typeName) {
      params.push(typeName);
      conditions.push(`type_name = $${params.length}`);
    }
    if (tableName) {
      params.push(tableName);
      conditions.push(`table_name = $${params.length}`);
    }

    if (conditions.length === 0) {
      throw new Error('Participant type metadata is required.');
    }

    const res = await client.query(
      `SELECT id, type_name, table_name FROM people_types WHERE ${conditions.join(' OR ')} LIMIT 1`,
      params
    );
    if (res.rowCount === 0) {
      throw new Error('Participant type is not configured in people_types.');
    }
    return res.rows[0];
  },

  async _getTypeStrategy(typeMeta, client = db) {
    const res = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND LOWER(table_name) = LOWER($1)
    `, [typeMeta.table_name]);
    const columns = new Set(res.rows.map(r => r.column_name));

    if (columns.has('student_id') && columns.has('full_name')) return 'student';
    if (columns.has('guest_id') && columns.has('guest_name')) return 'guest';
    return 'generic';
  },

  async _generateAndQueueInvitationEmails(eventId, logPrefix = 'INVITATION') {
    try {
      const generation = await InvitationService.autoGenerateForEvent(eventId);

      const sent = await InvitationEmailService.sendInvitations(eventId);

      return {
        ...generation,
        emailsSent: sent
      };
    } catch (invErr) {
      console.error(`[${logPrefix}] Invitation workflow failed:`, invErr);
      return {
        count: 0,
        blocked: 0,
        emailsSent: 0,
        message: invErr.message || 'Invitation workflow failed.'
      };
    }
  },

  _emptyImportResult(extra = {}) {
    return {
      recordsProcessed: 0,
      inserted: 0,
      updated: 0,
      unchanged: 0,
      duplicatesSkipped: 0,
      capacitySkipped: 0,
      slotsRemaining: 0,
      alreadyRegistered: 0,
      newFacultiesOrDepts: 0,
      totalRows: 0,
      addedToEvent: 0,
      updatedInEvent: 0,
      unchangedInEvent: 0,
      alreadyInEvent: 0,
      skippedDueToCapacity: 0,
      remainingCapacity: 0,
      ...extra
    };
  },

  _withImportSummary(summary) {
    const recordsProcessed = Number(summary.recordsProcessed ?? summary.totalRows ?? 0);
    const inserted = Number(summary.inserted ?? summary.addedToEvent ?? 0);
    const updated = Number(summary.updated ?? summary.updatedInEvent ?? 0);
    const unchanged = Number(summary.unchanged ?? summary.unchangedInEvent ?? 0);
    const alreadyRegistered = Number(summary.alreadyRegistered ?? summary.alreadyInEvent ?? 0);
    const fileDuplicates = Number(summary.duplicateRowsInFile ?? 0);
    const duplicatesSkipped = Number(summary.duplicatesSkipped ?? (alreadyRegistered + fileDuplicates));
    const capacitySkipped = Number(summary.capacitySkipped ?? summary.skippedDueToCapacity ?? 0);
    const slotsRemaining = Number(summary.slotsRemaining ?? summary.remainingCapacity ?? 0);
    const newFacultiesOrDepts = Number(
      summary.newFacultiesOrDepts ?? ((summary.newFaculties || 0) + (summary.newDepartments || 0))
    );

    return {
      ...summary,
      recordsProcessed,
      inserted,
      updated,
      unchanged,
      duplicatesSkipped,
      capacitySkipped,
      slotsRemaining,
      alreadyRegistered,
      newFacultiesOrDepts,
      totalRows: recordsProcessed,
      addedToEvent: inserted,
      updatedInEvent: updated,
      unchangedInEvent: unchanged,
      alreadyInEvent: alreadyRegistered,
      skippedDueToCapacity: capacitySkipped,
      remainingCapacity: slotsRemaining,
      summary: {
        recordsProcessed,
        inserted,
        updated,
        unchanged,
        duplicatesSkipped,
        capacitySkipped,
        slotsRemaining,
        alreadyRegistered,
        newFacultiesOrDepts
      }
    };
  },

  async importByType({ eventId, typeId, typeName, tableName, mapping, dataOrPath, confirmCapacity = false, isPath = true, dispatchInvitations = false }) {
    const typeMeta = await this._getPeopleTypeMeta({ typeId, typeName, tableName });
    const strategy = await this._getTypeStrategy(typeMeta);

    if (strategy === 'student') {
      const result = await this.importStudents(eventId, mapping, dataOrPath, confirmCapacity, isPath, typeMeta.id);
      if (dispatchInvitations && result.status !== 'capacity_exceeded' && (result.addedToEvent || 0) > 0) {
        result.invitations = await this._generateAndQueueInvitationEmails(eventId, 'UPLOAD-IMPORT');
      }
      return result;
    }
    if (strategy === 'guest') {
      const result = await this.importGuests(eventId, mapping, dataOrPath, confirmCapacity, isPath, typeMeta.id);
      if (dispatchInvitations && result.status !== 'capacity_exceeded' && (result.addedToEvent || 0) > 0) {
        result.invitations = await this._generateAndQueueInvitationEmails(eventId, 'UPLOAD-IMPORT');
      }
      return result;
    }

    if (!isPath) {
      throw new Error(`Manual registration is not supported for table: ${typeMeta.table_name}`);
    }
    return await this.importPeople(typeMeta.table_name, eventId, mapping, dataOrPath);
  },

  /**
   * Fetches all available people types from the metadata table.
   */
  async getPeopleTypes() {
    const query = 'SELECT * FROM people_types ORDER BY type_name ASC';
    const result = await db.query(query);
    return result.rows;
  },
  
  async getLookupData(tableName, filters = {}) {
    const key = (tableName || '').toLowerCase();
    console.log(`[DEBUG] getLookupData called for: ${key}`, { filters });
    
    const allowedTables = ['faculties', 'departments', 'people_types'];
    if (!allowedTables.includes(key)) {
      throw new Error(`Access to table ${tableName} is restricted.`);
    }

    const client = await db.pool.connect();
    try {
      let query = '';
      let params = [];

      if (key === 'faculties') {
        query = 'SELECT faculty_id as id, faculty_name as name FROM faculties ORDER BY faculty_name ASC';
      } else if (key === 'departments') {
        if (filters.faculty_id) {
          query = 'SELECT department_id as id, department_name as name, faculty_id FROM departments WHERE faculty_id = $1 ORDER BY department_name ASC';
          params = [filters.faculty_id];
        } else {
          query = 'SELECT department_id as id, department_name as name, faculty_id FROM departments ORDER BY department_name ASC';
        }
      } else if (key === 'people_types') {
        query = 'SELECT id, type_name as name FROM people_types ORDER BY 2 ASC';
      } else {
        query = `SELECT id, name FROM ${key} ORDER BY name ASC`;
      }

      console.log(`[DEBUG] Executing Query: ${query} with params:`, params);
      const res = await client.query(query, params);
      console.log(`[DEBUG] Rows returned: ${res.rowCount}`);
      return res.rows;
    } finally {
      client.release();
    }
  },

  /**
   * Dynamically builds a mapping schema from the live database.
   * - Queries information_schema.columns for all importable columns
   * - Detects FK relationships to mark relational fields as 'lookup' type
   * - No column names are hardcoded — 100% schema-driven
   */
  async getMappingSchema(tableName) {
    const key = (tableName || '').toLowerCase();

    // 1. Fetch all columns for the target table (exclude system/auto columns)
    const colResult = await db.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE LOWER(table_name) = $1
        AND table_schema = 'public'
        AND column_name NOT IN ('created_at', 'updated_at')
      ORDER BY ordinal_position
    `, [key]);

    if (colResult.rowCount === 0) {
      if (key === 'guests') {
        return [
          { column: 'guest_name', type: 'direct', label: 'Guest Name', required: true },
          { column: 'phone', type: 'direct', label: 'Phone', required: false },
          { column: 'email', type: 'direct', label: 'Email', required: false },
          { column: 'user_id', type: 'direct', label: 'External ID / Passport', required: false }
        ];
      }
      return [];
    }

    // 2. Fetch FK relationships for this table
    const fkResult = await db.query(`
      SELECT
        kcu.column_name                  AS fk_column,
        ccu.table_name                   AS ref_table,
        ccu.column_name                  AS ref_pk_column
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
        AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND LOWER(tc.table_name) = $1
    `, [key]);

    // Build a map: fk_column -> { ref_table, ref_pk_column }
    const fkMap = {};
    for (const fk of fkResult.rows) {
      fkMap[fk.fk_column] = { refTable: fk.ref_table, refPk: fk.ref_pk_column };
    }

    // 3. For each FK column, find the best "display name" column in the referenced table
    //    (first non-PK VARCHAR/TEXT column — the human-readable label)
    const lookupKeyCache = {};
    for (const fkCol of Object.keys(fkMap)) {
      const { refTable, refPk } = fkMap[fkCol];
      if (lookupKeyCache[refTable]) continue;
      const nameColResult = await db.query(`
        SELECT column_name FROM information_schema.columns
        WHERE LOWER(table_name) = LOWER($1)
          AND table_schema = 'public'
          AND data_type IN ('character varying', 'text')
          AND column_name != $2
        ORDER BY ordinal_position
        LIMIT 1
      `, [refTable, refPk]);
      lookupKeyCache[refTable] = nameColResult.rows[0]?.column_name || null;
    }

    // 4. Dynamic Extension Discovery (1:1 Relationships / Status Tables)
    // Find tables that reference this table where the FK is also their PK
    const extensionsRes = await db.query(`
      SELECT 
          referring_kcu.table_name AS extension_table,
          referring_kcu.column_name AS extension_column
      FROM 
          information_schema.table_constraints AS referring_tc
      JOIN 
          information_schema.key_column_usage AS referring_kcu
          ON referring_tc.constraint_name = referring_kcu.constraint_name
      JOIN 
          information_schema.constraint_column_usage AS target_ccu
          ON target_ccu.constraint_name = referring_tc.constraint_name
      JOIN 
          information_schema.table_constraints AS pk_tc
          ON pk_tc.table_name = referring_kcu.table_name 
          AND pk_tc.constraint_type = 'PRIMARY KEY'
      JOIN 
          information_schema.key_column_usage AS pk_kcu
          ON pk_kcu.constraint_name = pk_tc.constraint_name 
          AND pk_kcu.column_name = referring_kcu.column_name
      WHERE 
          referring_tc.constraint_type = 'FOREIGN KEY'
          AND LOWER(target_ccu.table_name) = $1
    `, [key]);

    const extensionColumns = [];
    for (const ext of extensionsRes.rows) {
      const extColResult = await db.query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns
        WHERE LOWER(table_name) = LOWER($1)
          AND table_schema = 'public'
          AND column_name NOT IN ('created_at', 'updated_at', $2)
        ORDER BY ordinal_position
      `, [ext.extension_table, ext.extension_column]);
      
      extColResult.rows.forEach(col => {
        extensionColumns.push({
          column:   col.column_name,
          type:     'direct',
          label:    col.column_name.replace(/^has_/, '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
          required: false // Extensions are typically optional
        });
      });
    }

    // 5. Build the final structured schema
    let schema = colResult.rows.map(col => {
      const isRequired = col.is_nullable === 'NO';
      const fk = fkMap[col.column_name];
      if (fk && lookupKeyCache[fk.refTable]) {
        return {
          column:       col.column_name,
          type:         'lookup',
          label:        `${col.column_name.replace(/_/g, ' ')} (from ${fk.refTable})`,
          lookupTable:  fk.refTable,
          lookupKey:    lookupKeyCache[fk.refTable],
          lookupValue:  col.column_name,  // the FK column itself stores the resolved ID
          required:     isRequired
        };
      }
      return {
        column:   col.column_name,
        type:     'direct',
        label:    col.column_name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        required: isRequired
      };
    });

    // Append dynamic extension columns
    schema = [...schema, ...extensionColumns];

    if (key === 'students') {
      const existingColumns = new Set(schema.map(field => field.column));
      [
        { column: 'has_exam_issue', label: 'Exam Issue' },
        { column: 'has_finance_issue', label: 'Finance Issue' }
      ].forEach(field => {
        if (!existingColumns.has(field.column)) {
          schema.push({
            column: field.column,
            type: 'direct',
            label: field.label,
            required: false
          });
        }
      });
    }

    // Fallback/Override for Residents of the "Guests" table if dynamic fetch is incomplete
    if (key === 'guests' && schema.length > 0) {
      // Ensure guest_id is excluded from mapping as it's SERIAL
      schema = schema.filter(f => f.column !== 'guest_id');
    }

    return schema;
  },

  /**
   * Flat column list — delegates to getMappingSchema.
   */
  async getTableColumns(tableName) {
    const schema = await this.getMappingSchema(tableName);
    return schema.map(f => f.column);
  },


  /**
   * Parses a file (CSV/XLSX) and extracts the headers.
   */
  async getFileHeaders(filePath) {
    try {
      const workbook = xlsx.readFile(filePath);
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      // Get only the first row for headers
      const headers = xlsx.utils.sheet_to_json(worksheet, { header: 1 })[0];
      return headers || [];
    } catch (err) {
      console.error('Failed to parse file headers:', err);
      throw new Error('Could not read file headers');
    }
  },

  /**
   * Internal helper to read file records as JSON
   */
  _readFileAsJson(filePath) {
    const workbook = xlsx.readFile(filePath);
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    return xlsx.utils.sheet_to_json(worksheet);
  },

  /**
   * Generalized import for Attendees (Guests, VIPs, etc.)
   */
  async importPeople(tableName, eventId, mapping, filePath) {
    if (Object.keys(mapping).length === 0) {
      return { count: 0 };
    }

    const results = this._readFileAsJson(filePath);
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN');
      const dbColumns = Object.values(mapping);

      for (const row of results) {
        const columns = [...dbColumns];
        const values = Object.keys(mapping).map(h => row[h]);

        const hasEventIdRows = await client.query(
          "SELECT 1 FROM information_schema.columns WHERE table_name=$1 AND column_name='event_id'",
          [tableName]
        );

        if (hasEventIdRows.rowCount > 0 && !columns.includes('event_id')) {
          columns.push('event_id');
          values.push(eventId);
        }

        const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
        const query = `INSERT INTO ${tableName} (${columns.join(', ')}) VALUES (${placeholders}) ON CONFLICT DO NOTHING`;
        await client.query(query, values);
      }
      await client.query('COMMIT');
      return { count: results.length, data: results };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  /**
   * Specialized import for Students with Batch Optimization & Duplicate Prevention.
   * Performs 4-pass resolution (Faculties -> Departments -> Students -> Participants).
   */
  async importStudents(eventId, mapping, dataOrPath, confirmCapacity = false, isPath = true, typeId = null) {
    if (mapping && Object.keys(mapping).length === 0) {
      return this._emptyImportResult({ insertedStudents: 0, skippedDuplicates: 0, newFaculties: 0, newDepartments: 0, data: [] });
    }

    const rows = isPath ? this._readFileAsJson(dataOrPath) : dataOrPath;
    if (!rows || !rows.length) return this._emptyImportResult({ insertedStudents: 0, skippedDuplicates: 0, newFaculties: 0, newDepartments: 0, data: [] });

    const client = await db.pool.connect();
    
    // Result counters
    const summary = {
      totalRows: rows.length,
      insertedStudents: 0,
      skippedDuplicates: 0,
      duplicateRowsInFile: 0,
      newFaculties: 0,
      newDepartments: 0,
      addedToEvent: 0,
      alreadyInEvent: 0,
      skippedDueToCapacity: 0,
      remainingCapacity: 0
    };

    try {
      await client.query('BEGIN');

      // --- PASS -1: Event Status & Capacity Check ---
      const eventRes = await client.query('SELECT status, max_capacity FROM events WHERE id = $1', [eventId]);
      const event = eventRes.rows[0];
      if (!event) throw new Error('Event not found.');
      if (event.status !== 'active') throw new Error('Sorry, this event is closed.');

      const countRes = await client.query('SELECT COUNT(*) FROM event_participants WHERE event_id = $1', [eventId]);
      const currentCount = parseInt(countRes.rows[0].count, 10);
      const capacityLimit = event.max_capacity || Infinity;
      let remaining = capacityLimit - currentCount;

      // If remaining is 0 or less, we don't throw yet. 
      // We let the pre-flight check or PASS 4 deal with it so the user gets a handled response.

      // --- PASS 0: Setup Mapping Helpers ---
      const getVal = (row, dbColumn) => {
        if (!mapping) {
          const val = row[dbColumn];
          // If it's a hybrid object { id, name, isNew }, return it directly
          if (typeof val === 'object' && val !== null && 'name' in val) {
            return val;
          }
          return val !== undefined ? String(val).trim() : undefined;
        }
        const excelHeader = Object.keys(mapping).find(k => mapping[k] === dbColumn);
        return excelHeader ? String(row[excelHeader] || '').trim() : undefined;
      };

      // --- PASS 1: Resolve Faculties ---
      const facultyValues = [...new Set(rows.map(r => getVal(r, 'faculty_id')).filter(Boolean))];
      const facultyCache = {}; // id or name.toLowerCase() -> id

      for (const val of facultyValues) {
        let fId = null;
        let fName = null;

        if (typeof val === 'object' && val !== null) {
          // New structured hybrid payload
          if (!val.isNew && val.id) {
            fId = parseInt(val.id);
            facultyCache[val.id] = fId;
          } else {
            fName = val.name?.trim();
          }
        } else {
          // Legacy or Excel import
          const isNumeric = !isNaN(val) && !isNaN(parseInt(val));
          if (isNumeric) {
            fId = parseInt(val);
            facultyCache[val] = fId;
          } else {
            fName = String(val).trim();
          }
        }

        if (fId && !facultyCache[String(fName || '').toLowerCase()]) {
          // If we have an ID but don't know the name yet, fetch it for cache
          const nameRes = await client.query('SELECT faculty_name FROM faculties WHERE faculty_id = $1', [fId]);
          if (nameRes.rowCount > 0 && nameRes.rows[0].faculty_name) {
            facultyCache[nameRes.rows[0].faculty_name.toLowerCase()] = fId;
          }
        } else if (fName) {
          const lowerName = String(fName).toLowerCase();
          if (facultyCache[lowerName]) continue;

          // Lookup by name
          const exFac = await client.query(
            'SELECT faculty_id FROM faculties WHERE LOWER(faculty_name) = LOWER($1) LIMIT 1',
            [fName]
          );
          if (exFac.rowCount > 0) {
            facultyCache[lowerName] = exFac.rows[0].faculty_id;
          } else {
            const insFac = await client.query(
              'INSERT INTO faculties (faculty_name) VALUES ($1) RETURNING faculty_id',
              [fName]
            );
            facultyCache[lowerName] = insFac.rows[0].faculty_id;
            summary.newFaculties++;
          }
        }
      }

      // --- PASS 2: Resolve Departments ---
      const departmentCache = {}; // "deptNameOrId|facId" -> deptId

      for (const row of rows) {
        const dVal = getVal(row, 'department_id');
        const fVal = getVal(row, 'faculty_id');
        
        if (dVal && fVal) {
          // Get the resolved faculty ID
          let fId;
          if (typeof fVal === 'object' && fVal !== null) {
            fId = fVal.isNew ? facultyCache[String(fVal.name || '').toLowerCase()] : parseInt(fVal.id);
          } else {
            const fIsNumeric = !isNaN(fVal) && !isNaN(parseInt(fVal));
            fId = fIsNumeric ? parseInt(fVal) : facultyCache[String(fVal || '').toLowerCase()];
          }

          if (!fId) continue;

          let dId = null;
          let dName = null;

          if (typeof dVal === 'object' && dVal !== null) {
            if (!dVal.isNew && dVal.id) {
              dId = parseInt(dVal.id);
            } else {
              dName = dVal.name?.trim();
            }
          } else {
            const dIsNumeric = !isNaN(dVal) && !isNaN(parseInt(dVal));
            if (dIsNumeric) {
              dId = parseInt(dVal);
            } else {
              dName = String(dVal).trim();
            }
          }

          const cacheKey = dId ? `${dId}|${fId}` : `${String(dName || '').toLowerCase()}|${fId}`;
          if (departmentCache[cacheKey]) continue;

          if (dId) {
            departmentCache[cacheKey] = dId;
          } else if (dName) {
            const exDept = await client.query(
              'SELECT department_id FROM departments WHERE LOWER(department_name) = LOWER($1) AND faculty_id = $2 LIMIT 1',
              [dName, fId]
            );
            if (exDept.rowCount > 0) {
              departmentCache[cacheKey] = exDept.rows[0].department_id;
            } else {
              const insDept = await client.query(
                'INSERT INTO departments (department_name, faculty_id) VALUES ($1, $2) RETURNING department_id',
                [dName, fId]
              );
              departmentCache[cacheKey] = insDept.rows[0].department_id;
              summary.newDepartments++;
            }
          }
        }
      }

      // --- PASS 3 PREP: Resolve participant type from DB metadata ---
      const typeMeta = typeId
        ? await this._getPeopleTypeMeta({ typeId }, client)
        : await this._getPeopleTypeMeta({ tableName: 'students' }, client);
      const participantTypeId = typeMeta.id;

      // --- PASS 4 PREP: Strict (EventID AND UserID) Batch Check ---
      const existingParticipantsRes = await client.query(
        'SELECT user_id FROM event_participants WHERE event_id = $1',
        [eventId]
      );
      const idsSet = new Set(existingParticipantsRes.rows.map(p => p.user_id));
      const fileIdsSet = new Set();

      for (const row of rows) {
        const studentId = getVal(row, 'student_id');
        const name      = getVal(row, 'full_name');
        const phone     = getVal(row, 'phone');
        const email     = getVal(row, 'email');
        const gpa       = getVal(row, 'gpa');

        if (!studentId) {
          row.import_action = 'invalid';
          summary.totalRows--; 
          continue; 
        }

        if (fileIdsSet.has(studentId)) {
          row.import_action = 'duplicate';
          summary.duplicateRowsInFile++;
          continue;
        }
        fileIdsSet.add(studentId);

        const fVal = getVal(row, 'faculty_id');
        const dVal = getVal(row, 'department_id');

        // Resolve fId from cache
        let fId = null;
        if (fVal) {
          if (typeof fVal === 'object' && fVal !== null) {
            fId = fVal.isNew ? facultyCache[String(fVal.name || '').toLowerCase()] : parseInt(fVal.id);
          } else {
            fId = !isNaN(fVal) ? parseInt(fVal) : facultyCache[String(fVal).toLowerCase()];
          }
        }

        // Resolve dId from cache
        let dId = null;
        if (dVal && fId) {
          if (typeof dVal === 'object' && dVal !== null) {
            dId = dVal.isNew ? departmentCache[`${String(dVal.name || '').toLowerCase()}|${fId}`] : parseInt(dVal.id);
          } else {
            dId = !isNaN(dVal) ? parseInt(dVal) : departmentCache[`${String(dVal).toLowerCase()}|${fId}`];
          }
        }

        // --- AUTO-EXCLUSION DETECTION ---
        const financeIssue = getVal(row, 'has_finance_issue');
        const examIssue = getVal(row, 'has_exam_issue');
        
        // Helper to normalize truthy values from Excel (True, 1, Yes, etc.)
        const isTrue = (val) => {
          if (!val) return false;
          const s = String(val).toLowerCase().trim();
          return s === 'true' || s === '1' || s === 'yes' || s === 'y' || s === 't';
        };

        const hasFinance = isTrue(financeIssue);
        const hasExam = isTrue(examIssue);
        const isRejected = hasFinance || hasExam;
        const rejectionReason = hasFinance ? 'Finance issue' : (hasExam ? 'Exam issue' : null);

        // --- STUDENT & STATUS & EVENT PARTICIPANT UPSERT LOGIC ---
        // 1. Fetch current DB state for student, status, and participation in this event
        const currentStudentRes = await client.query(`
          SELECT 
            s.full_name, s.department_id, s.faculty_id, s.phone, s.email, s.gpa,
            ss.has_finance_issue, ss.has_exam_issue,
            ep.eventparticipant_id, ep.status AS ep_status, ep.reason AS ep_reason
          FROM students s
          LEFT JOIN student_status ss ON ss.student_id = s.student_id
          LEFT JOIN event_participants ep ON ep.event_id = $1 AND ep.user_id = s.student_id
          WHERE s.student_id = $2
        `, [eventId, studentId]);

        const existingRec = currentStudentRes.rows[0];

        let studentChanged = false;
        let statusChanged = false;
        let participantChanged = false;
        const changesList = [];

        if (!existingRec) {
          // --- NEW STUDENT INSERT ---
          const studentRes = await client.query(`
            INSERT INTO students (student_id, full_name, department_id, faculty_id, phone, email, gpa)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING student_id
          `, [studentId, name, dId, fId, phone, email, gpa || null]);

          if (studentRes.rowCount > 0) {
            summary.insertedStudents++;
          }

          await client.query(`
            INSERT INTO student_status (student_id, has_finance_issue, has_exam_issue)
            VALUES ($1, $2, $3)
            ON CONFLICT (student_id) DO UPDATE SET
              has_finance_issue = EXCLUDED.has_finance_issue,
              has_exam_issue = EXCLUDED.has_exam_issue
          `, [studentId, hasFinance, hasExam]);

          if (eventId && participantTypeId) {
            if (summary.addedToEvent < remaining) {
              const targetStatus = isRejected ? 'rejected' : 'eligible';
              const insertParticipantRes = await client.query(`
                INSERT INTO event_participants (event_id, user_id, type_id, status, reason)
                VALUES ($1, $2, $3, $4, $5)
                ON CONFLICT (event_id, user_id) DO NOTHING
                RETURNING eventparticipant_id
              `, [eventId, studentId, participantTypeId, targetStatus, rejectionReason]);

              if (insertParticipantRes.rowCount > 0) {
                row.import_action = 'inserted';
                summary.addedToEvent++;
                idsSet.add(studentId);
              } else {
                row.import_action = 'duplicate';
                summary.alreadyInEvent++;
              }
            } else {
              row.import_action = 'capacity_skipped';
              summary.skippedDueToCapacity++;
            }
          }
        } else {
          // --- EXISTING STUDENT MATCH (UPSERT / UPDATE IF CHANGED) ---
          const incomingGpa = (gpa !== undefined && gpa !== null && String(gpa).trim() !== '') ? parseFloat(gpa) : null;
          const currentGpa = existingRec.gpa !== null && existingRec.gpa !== undefined ? parseFloat(existingRec.gpa) : null;

          const trimOrNull = (v) => (v !== undefined && v !== null ? String(v).trim() : null);

          console.log(`[UPSERT DEBUG] Checking student_id ${studentId}:`);
          console.log(`  Incoming: name="${name}", phone="${phone}", email="${email}", gpa=${incomingGpa}, hasFinance=${hasFinance}, hasExam=${hasExam}`);
          console.log(`  Existing: name="${existingRec.full_name}", phone="${existingRec.phone}", email="${existingRec.email}", gpa=${currentGpa}, hasFinance=${existingRec.has_finance_issue}, hasExam=${existingRec.has_exam_issue}`);

          if (name && trimOrNull(name) !== trimOrNull(existingRec.full_name)) {
            changesList.push({ field: 'full_name', old: existingRec.full_name, new: name });
            studentChanged = true;
          }
          if (dId !== null && dId !== undefined && dId !== existingRec.department_id) {
            changesList.push({ field: 'department_id', old: existingRec.department_id, new: dId });
            studentChanged = true;
          }
          if (fId !== null && fId !== undefined && fId !== existingRec.faculty_id) {
            changesList.push({ field: 'faculty_id', old: existingRec.faculty_id, new: fId });
            studentChanged = true;
          }
          if (phone !== undefined && trimOrNull(phone) !== trimOrNull(existingRec.phone)) {
            changesList.push({ field: 'phone', old: existingRec.phone, new: phone });
            studentChanged = true;
          }
          if (email !== undefined && trimOrNull(email) !== trimOrNull(existingRec.email)) {
            changesList.push({ field: 'email', old: existingRec.email, new: email });
            studentChanged = true;
          }
          if (incomingGpa !== null && (currentGpa === null || Math.abs(incomingGpa - currentGpa) > 0.001)) {
            changesList.push({ field: 'gpa', old: existingRec.gpa, new: gpa });
            studentChanged = true;
          }

          if (hasFinance !== (Boolean(existingRec.has_finance_issue))) {
            changesList.push({ field: 'has_finance_issue', old: Boolean(existingRec.has_finance_issue), new: hasFinance });
            statusChanged = true;
          }
          if (hasExam !== (Boolean(existingRec.has_exam_issue))) {
            changesList.push({ field: 'has_exam_issue', old: Boolean(existingRec.has_exam_issue), new: hasExam });
            statusChanged = true;
          }

          const targetEpStatus = isRejected ? 'rejected' : 'eligible';
          const targetEpReason = rejectionReason;

          if (existingRec.eventparticipant_id) {
            if (targetEpStatus !== existingRec.ep_status || targetEpReason !== existingRec.ep_reason) {
              changesList.push({ field: 'status', old: existingRec.ep_status, new: targetEpStatus });
              changesList.push({ field: 'reason', old: existingRec.ep_reason, new: targetEpReason });
              participantChanged = true;
            }
          }

          console.log(`[UPSERT DEBUG] Result for ${studentId}: studentChanged=${studentChanged}, statusChanged=${statusChanged}, participantChanged=${participantChanged}, changes=`, changesList);

          // Execute updates ONLY for fields that actually changed
          if (studentChanged) {
            await client.query(`
              UPDATE students
              SET 
                full_name = COALESCE(NULLIF($1, ''), full_name),
                department_id = COALESCE($2, department_id),
                faculty_id = COALESCE($3, faculty_id),
                phone = COALESCE(NULLIF($4, ''), phone),
                email = COALESCE(NULLIF($5, ''), email),
                gpa = COALESCE($6, gpa)
              WHERE student_id = $7
            `, [name, dId, fId, phone, email, incomingGpa, studentId]);
          }

          if (statusChanged) {
            await client.query(`
              INSERT INTO student_status (student_id, has_finance_issue, has_exam_issue)
              VALUES ($1, $2, $3)
              ON CONFLICT (student_id) DO UPDATE SET
                has_finance_issue = EXCLUDED.has_finance_issue,
                has_exam_issue = EXCLUDED.has_exam_issue
            `, [studentId, hasFinance, hasExam]);
          }

          if (existingRec.eventparticipant_id) {
            if (participantChanged) {
              await client.query(`
                UPDATE event_participants
                SET status = $1, reason = $2
                WHERE eventparticipant_id = $3
              `, [targetEpStatus, targetEpReason, existingRec.eventparticipant_id]);
            }

            if (studentChanged || statusChanged || participantChanged) {
              row.import_action = 'updated';
              summary.updatedInEvent++;
              // Audit log
              await client.query(`
                INSERT INTO system_activity_logs (action_type, entity_type, entity_id, description, metadata)
                VALUES ($1, $2, $3, $4, $5)
              `, [
                'PARTICIPANT_BULK_UPSERT',
                'students',
                studentId,
                `Updated student ${studentId} during bulk re-upload`,
                JSON.stringify({ eventId, studentId, changes: changesList })
              ]);
            } else {
              row.import_action = 'unchanged';
              summary.unchangedInEvent++;
            }
          } else {
            // Existing student in DB, but not yet added to this event
            if (summary.addedToEvent < remaining) {
              const insertParticipantRes = await client.query(`
                INSERT INTO event_participants (event_id, user_id, type_id, status, reason)
                VALUES ($1, $2, $3, $4, $5)
                ON CONFLICT (event_id, user_id) DO NOTHING
                RETURNING eventparticipant_id
              `, [eventId, studentId, participantTypeId, targetEpStatus, targetEpReason]);

              if (insertParticipantRes.rowCount > 0) {
                row.import_action = 'inserted';
                summary.addedToEvent++;
                idsSet.add(studentId);
              } else {
                row.import_action = 'duplicate';
                summary.alreadyInEvent++;
              }
            } else {
              row.import_action = 'capacity_skipped';
              summary.skippedDueToCapacity++;
            }
          }
        }

        // Attach status to the row object for frontend pre-population
        row.is_auto_excluded = isRejected;
        row.exclusion_reason = rejectionReason;
      }

      summary.remainingCapacity = Math.max(0, remaining - summary.addedToEvent);

      await client.query('COMMIT');
      return this._withImportSummary({
        ...summary,
        duplicatesSkipped: summary.alreadyInEvent + summary.duplicateRowsInFile,
        data: rows
      });
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Batch Import Failure:', err);
      throw err;
    } finally {
      client.release();
    }
  },

  /**
   * Finalizes participation and updates issues with strict duplication and capacity protection
   */
  async processParticipation(eventId, studentData, exclusions, typeName = null, typeId = null) {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');

      // --- Capacity & Status Check ---
      const eventRes = await client.query('SELECT status, max_capacity FROM events WHERE id = $1', [eventId]);
      const event = eventRes.rows[0];
      if (event.status !== 'active') throw new Error('Sorry, this event is closed.');

      const countRes = await client.query('SELECT COUNT(*) FROM event_participants WHERE event_id = $1', [eventId]);
      const currentCount = parseInt(countRes.rows[0].count, 10);
      const capacityLimit = event.max_capacity || Infinity;
      let remaining = capacityLimit - currentCount;

      const typeMeta = await this._getPeopleTypeMeta({ typeId, typeName }, client);
      const finalTypeId = typeMeta.id;
      const strategy = await this._getTypeStrategy(typeMeta, client);
      const usesGuestRecord = strategy === 'guest';

      // STRICT PROTECTION: Fetch current manifest for the event 
      const currentRes = await client.query('SELECT user_id FROM event_participants WHERE event_id = $1', [eventId]);
      const currentIdsSet = new Set(currentRes.rows.map(r => r.user_id));

      let newlyAdded = 0;

      for (const student of studentData) {
        const studentId = student.student_id;

        const exclusion = exclusions.find(e => e.student_id === studentId);
        const guestRefId = usesGuestRecord ? parseInt(studentId, 10) : null;
        const nextStatus = exclusion ? 'rejected' : 'eligible';
        const nextReason = exclusion ? exclusion.reason : null;

        if (currentIdsSet.has(studentId)) {
          if (!usesGuestRecord) {
            await client.query(`
              UPDATE student_status
              SET has_finance_issue = $1, has_exam_issue = $2
              WHERE student_id = $3
            `, [nextReason === 'Finance issue', nextReason === 'Exam issue', studentId]);
          }

          await client.query(`
            UPDATE event_participants
            SET status = $1, reason = $2, guest_ref_id = COALESCE($3, guest_ref_id)
            WHERE event_id = $4 AND user_id = $5
          `, [nextStatus, nextReason, guestRefId, eventId, studentId]);
          continue;
        }

        // Capacity Block
        if (newlyAdded >= remaining) break;

        if (exclusion) {
          // Update student status ONLY for graduates
          if (!usesGuestRecord) {
            await client.query(`
              UPDATE student_status 
              SET has_finance_issue = $1, has_exam_issue = $2
              WHERE student_id = $3
            `, [exclusion.reason === 'Finance issue', exclusion.reason === 'Exam issue', studentId]);
          }

          await client.query(`
            INSERT INTO event_participants (event_id, user_id, type_id, status, reason, guest_ref_id)
            VALUES ($1, $2, $3, 'rejected', $4, $5)
            ON CONFLICT (event_id, user_id) 
            DO UPDATE SET status = EXCLUDED.status, reason = EXCLUDED.reason, guest_ref_id = EXCLUDED.guest_ref_id
          `, [eventId, studentId, finalTypeId, exclusion.reason, guestRefId]);
        } else {
          await client.query(`
            INSERT INTO event_participants (event_id, user_id, type_id, status, guest_ref_id)
            VALUES ($1, $2, $3, 'eligible', $4)
            ON CONFLICT (event_id, user_id) 
            DO UPDATE SET status = EXCLUDED.status, guest_ref_id = EXCLUDED.guest_ref_id
          `, [eventId, studentId, finalTypeId, guestRefId]);
        }
        
        currentIdsSet.add(studentId);
        newlyAdded++;
      }

      await client.query('COMMIT');

      // --- NEW: Automatic Invitation Generation (Blocking) ---
      const invitations = await this._generateAndQueueInvitationEmails(eventId, 'INVITATION');

      return { success: true, invitations };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  /**
   * Updates participation status for a specific user in an event. 
   * Uses the Exclusion Registry logic: Atomic UPDATE if exists.
   */
  async updateParticipationStatus(eventId, userId, isParticipating, typeId = null) {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      
      // Step 1: Check Record Exists
      const existsRes = await client.query(
        'SELECT status FROM event_participants WHERE event_id = $1 AND user_id = $2',
        [eventId, userId]
      );

      // --- NEW: Capacity Check if we are re-including ---
      if (isParticipating) {
        const capacityRes = await client.query(`
          SELECT 
            e.max_capacity,
            (SELECT COUNT(*) FROM event_participants WHERE event_id = $1 AND status = 'eligible') as current_count
          FROM events e
          WHERE e.id = $1
        `, [eventId]);
        
        const eventData = capacityRes.rows[0];
        if (eventData && eventData.max_capacity && parseInt(eventData.current_count) >= eventData.max_capacity) {
           throw new Error("Event is already full. No more invitations can be generated.");
        }
      }

      let action = 'none';
      if (existsRes.rowCount > 0) {
        // Step 2: If Exists -> UPDATE
        const newStatus = isParticipating ? 'eligible' : 'rejected';
        await client.query(`
          UPDATE event_participants
          SET is_participating = $1, status = $2, reason = $3
          WHERE user_id = $4 AND event_id = $5
        `, [isParticipating, newStatus, isParticipating ? null : 'Excluded by Admin', userId, eventId]);
        action = 'updated';
      } else {
        // Step 3: If Not Exists -> Insert new record
        let finalTypeId = typeId;
        if (!finalTypeId) {
           const typeMeta = await this._getPeopleTypeMeta({ tableName: 'students' }, client);
           finalTypeId = typeMeta.id;
        }

        if (!finalTypeId) throw new Error("Participant type classification required for initial entry.");

        const status = isParticipating ? 'eligible' : 'rejected';
        await client.query(`
          INSERT INTO event_participants (event_id, user_id, type_id, status, is_participating, reason)
          VALUES ($1, $2, $3, $4, $5, $6)
        `, [eventId, userId, finalTypeId, status, isParticipating, isParticipating ? null : 'Excluded by Admin']);
        action = 'inserted';
      }
      
      await client.query('COMMIT');

      // --- NEW: Post-Inclusion Automation Trigger ---
      if (isParticipating) {
        await this._generateAndQueueInvitationEmails(eventId, 'RE-INCLUDE');
      }

      return { success: true, action };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async transferParticipant({ userId, sourceEventId, targetEventId }) {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');

      // 1. Validate target event (exists, active, capacity)
      const targetEvent = await EventModel.getById(targetEventId);
      if (!targetEvent) throw new Error('Target event not discovered.');
      if (targetEvent.status !== 'active') throw new Error('Target event is not active for transfers.');

      const currentCountRes = await client.query(
        "SELECT COUNT(*) FROM event_participants WHERE event_id = $1 AND status = 'eligible' AND is_participating = TRUE",
        [targetEventId]
      );
      const currentCount = parseInt(currentCountRes.rows[0].count);
      if (targetEvent.max_capacity && currentCount >= targetEvent.max_capacity) {
        throw new Error('Sorry, target event is at maximum capacity.');
      }

      // 2. Prevent duplicates
      const dupCheck = await client.query(
        'SELECT 1 FROM event_participants WHERE event_id = $1 AND user_id = $2',
        [targetEventId, userId]
      );
      if (dupCheck.rowCount > 0) {
        throw new Error('Participant is already assigned to the target event.');
      }

      // 3. Preserve the source event row and create a separate target-event assignment.
      // Invitations and attendance records reference eventparticipant_id, so changing
      // event_id in-place would move history away from the original event.
      const sourceRes = await client.query(
        'SELECT * FROM event_participants WHERE user_id = $1 AND event_id = $2 LIMIT 1',
        [userId, sourceEventId]
      );

      if (sourceRes.rowCount === 0) {
        throw new Error('Participant was not found in the source event.');
      }

      const source = sourceRes.rows[0];
      const insertRes = await client.query(`
        INSERT INTO event_participants (
          event_id,
          user_id,
          type_id,
          status,
          is_participating,
          reason,
          guest_ref_id
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *
      `, [
        targetEventId,
        source.user_id,
        source.type_id,
        source.status,
        source.is_participating,
        source.reason,
        source.guest_ref_id
      ]);

      await client.query('COMMIT');
      return {
        success: true,
        targetEventName: targetEvent.event_name,
        preservedSourceEventId: sourceEventId,
        eventParticipant: insertRes.rows[0]
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /**
   * Search database securely for Participation Filtering step.
   * Maps Guests data to Student schema identifiers gracefully.
   */
  async searchPeoplePreview(searchTerm, typeIdentifier = null) {
    const typeMeta = await this._getPeopleTypeMeta({ typeId: typeIdentifier, typeName: typeIdentifier });
    const strategy = await this._getTypeStrategy(typeMeta);
    const term = `%${searchTerm}%`;

    if (strategy === 'guest') {
      const query = `
        SELECT guest_id AS student_id, guest_name AS full_name, phone, email 
        FROM guests 
        WHERE guest_name ILIKE $1
        LIMIT 50
      `;
      const result = await db.query(query, [term]);
      return result.rows;
    }

    if (strategy === 'student') {
      const query = `
        SELECT student_id, full_name, phone, email 
        FROM students 
        WHERE student_id ILIKE $1 OR full_name ILIKE $1
        LIMIT 50
      `;
      const result = await db.query(query, [term]);
      return result.rows;
    }

    return [];
  },

  /**
   * Specialized import for Guests.
   * Performs dynamic mapping and links records to event participation.
   */
  async importGuests(eventId, mapping, dataOrPath, confirmCapacity = false, isPath = true, typeId = null) {
    if (mapping && Object.keys(mapping).length === 0) {
      return this._emptyImportResult({ insertedGuests: 0, data: [] });
    }

    const rows = isPath ? this._readFileAsJson(dataOrPath) : dataOrPath;
    if (!rows || !rows.length) return this._emptyImportResult({ insertedGuests: 0, data: [] });

    const client = await db.pool.connect();
    const summary = {
      totalRows: rows.length,
      insertedGuests: 0,
      addedToEvent: 0,
      alreadyInEvent: 0,
      duplicateRowsInFile: 0,
      skippedDueToCapacity: 0,
      remainingCapacity: 0,
      newFaculties: 0, // for UI compatibility
      newDepartments: 0 // for UI compatibility
    };

    try {
      await client.query('BEGIN');

      // 1. Capacity & Status Check
      const eventRes = await client.query('SELECT status, max_capacity FROM events WHERE id = $1', [eventId]);
      const event = eventRes.rows[0];
      if (!event) throw new Error('Event not found.');
      if (event.status !== 'active') throw new Error('Sorry, this event is closed.');

      const countRes = await client.query('SELECT COUNT(*) FROM event_participants WHERE event_id = $1', [eventId]);
      const currentCount = parseInt(countRes.rows[0].count, 10);
      const capacityLimit = event.max_capacity || Infinity;
      let remaining = capacityLimit - currentCount;

      const getVal = (row, dbColumn) => {
        if (!mapping) return row[dbColumn];
        const excelHeader = Object.keys(mapping).find(k => mapping[k] === dbColumn);
        return excelHeader ? String(row[excelHeader] || '').trim() : undefined;
      };

      // 3. Resolve participant type from DB metadata
      const typeMeta = typeId
        ? await this._getPeopleTypeMeta({ typeId }, client)
        : await this._getPeopleTypeMeta({ tableName: 'guests' }, client);
      const guestTypeId = typeMeta.id;

      // 4. Fetch existing participants
      const currentParticipantsRes = await client.query(
        'SELECT user_id, guest_ref_id FROM event_participants WHERE event_id = $1',
        [eventId]
      );
      const idsSet = new Set(currentParticipantsRes.rows.map(p => p.user_id));
      const guestRefsSet = new Set(currentParticipantsRes.rows.map(p => p.guest_ref_id).filter(Boolean).map(String));
      const fileKeysSet = new Set();

      for (const row of rows) {
        const name = getVal(row, 'guest_name');
        const phone = getVal(row, 'phone');
        const email = getVal(row, 'email');
        const userIdFromExcel = getVal(row, 'user_id');

        if (!name) {
          row.import_action = 'invalid';
          summary.totalRows--;
          continue;
        }

        const fileKey = String(userIdFromExcel || email || `${name}|${phone || ''}`).trim().toLowerCase();
        if (fileKeysSet.has(fileKey)) {
          row.import_action = 'duplicate';
          summary.duplicateRowsInFile++;
          continue;
        }
        fileKeysSet.add(fileKey);

        // --- GUEST UPSERT LOGIC ---
        let guestId;
        const existingGuest = await client.query(
          'SELECT guest_id, guest_name, phone, email FROM guests WHERE guest_name = $1 AND (phone IS NOT DISTINCT FROM $2 OR email IS NOT DISTINCT FROM $3) LIMIT 1',
          [name, phone || null, email || null]
        );

        let guestUpdated = false;
        const changesList = [];

        if (existingGuest.rowCount > 0) {
          const eg = existingGuest.rows[0];
          guestId = eg.guest_id;

          if (name && name !== eg.guest_name) {
            changesList.push({ field: 'guest_name', old: eg.guest_name, new: name });
            guestUpdated = true;
          }
          if (phone !== undefined && phone !== eg.phone) {
            changesList.push({ field: 'phone', old: eg.phone, new: phone });
            guestUpdated = true;
          }
          if (email !== undefined && email !== eg.email) {
            changesList.push({ field: 'email', old: eg.email, new: email });
            guestUpdated = true;
          }

          if (guestUpdated) {
            await client.query(
              'UPDATE guests SET guest_name = COALESCE(NULLIF($1, \'\'), guest_name), phone = COALESCE(NULLIF($2, \'\'), phone), email = COALESCE(NULLIF($3, \'\'), email) WHERE guest_id = $4',
              [name, phone, email, guestId]
            );
          }
        } else {
          const insRes = await client.query(
            'INSERT INTO guests (guest_name, phone, email) VALUES ($1, $2, $3) RETURNING guest_id',
            [name, phone, email]
          );
          guestId = insRes.rows[0].guest_id;
          summary.insertedGuests++;
        }

        row.guest_id = guestId; // Attach for frontend synchronization

        // --- Participation Link & Summary Tracking ---
        const finalUserId = userIdFromExcel || String(guestId);
        const isInEvent = idsSet.has(finalUserId) || guestRefsSet.has(String(guestId));

        if (isInEvent) {
          if (guestUpdated) {
            row.import_action = 'updated';
            summary.updatedInEvent = (summary.updatedInEvent || 0) + 1;
            await client.query(`
              INSERT INTO system_activity_logs (action_type, entity_type, entity_id, description, metadata)
              VALUES ($1, $2, $3, $4, $5)
            `, [
              'PARTICIPANT_BULK_UPSERT',
              'guests',
              String(guestId),
              `Updated guest ${guestId} during bulk re-upload`,
              JSON.stringify({ eventId, guestId, changes: changesList })
            ]);
          } else {
            row.import_action = 'unchanged';
            summary.unchangedInEvent = (summary.unchangedInEvent || 0) + 1;
          }
          summary.alreadyInEvent++;
        } else if (summary.addedToEvent < remaining) {
          const insertParticipantRes = await client.query(`
            INSERT INTO event_participants (event_id, user_id, type_id, status, guest_ref_id)
            VALUES ($1, $2, $3, 'eligible', $4)
            ON CONFLICT DO NOTHING
            RETURNING eventparticipant_id
          `, [eventId, finalUserId, guestTypeId || null, guestId]);

          if (insertParticipantRes.rowCount > 0) {
            row.import_action = 'inserted';
            summary.addedToEvent++;
            idsSet.add(finalUserId);
            guestRefsSet.add(String(guestId));
          } else {
            row.import_action = 'unchanged';
            summary.unchangedInEvent = (summary.unchangedInEvent || 0) + 1;
            summary.alreadyInEvent++;
          }
        } else {
          row.import_action = 'capacity_skipped';
          summary.skippedDueToCapacity++;
        }
      }

      summary.remainingCapacity = Math.max(0, remaining - summary.addedToEvent);
      await client.query('COMMIT');
      return this._withImportSummary({
        ...summary,
        duplicatesSkipped: summary.alreadyInEvent + summary.duplicateRowsInFile,
        data: rows
      });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  /**
   * Manual registration of people.
   * Reuses the import logic but accepts direct data.
   */
  async manualRegister(eventId, typeName, peopleData, confirmCapacity = false, typeId = null) {
    const result = await this.importByType({
      eventId,
      typeId,
      typeName,
      mapping: null,
      dataOrPath: peopleData,
      confirmCapacity,
      isPath: false
    });

    if (result.status !== 'capacity_exceeded' && (result.addedToEvent || 0) > 0) {
      result.invitations = await this._generateAndQueueInvitationEmails(eventId, 'MANUAL-REGISTER');
    }

    return result;
  }
};

module.exports = PeopleService;
