import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AlertModal from './AlertModal';
import ConfirmModal from './ConfirmModal';
import { peopleService, eventModelService } from '../services/api';
import invitationService from '../services/invitationService';
import ManualRegistrationForm from './ManualRegistrationForm';

const PeopleAssignmentModal = ({ isOpen, onClose, user }) => {
  const [step, setStep] = useState(1);
  const [assignmentMode, setAssignmentMode] = useState(null); // 'upload' | 'manual'
  const [loading, setLoading] = useState(false);
  
  // Selection States
  const [events, setEvents] = useState([]);
  const [peopleTypes, setPeopleTypes] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [selectedTypeId, setSelectedTypeId] = useState('');
  
  // File States
  const [file, setFile] = useState(null);
  const [fileHeaders, setFileHeaders] = useState([]);
  const [schemaFields, setSchemaFields] = useState([]); // [{ column, type, label, lookupTable? }]
  const [serverFilePath, setServerFilePath] = useState('');
  const [mapping, setMapping] = useState({});
  
  // Student Specific States
  const [importedStudents, setImportedStudents] = useState([]);
  const [exclusions, setExclusions] = useState([]); // Array of { student_id, reason }
  const [importSummary, setImportSummary] = useState(null);

  // Divide Invitations & Capacity Validation States
  const [validationData, setValidationData] = useState(null);
  const [invitationsPerParticipant, setInvitationsPerParticipant] = useState(2);
  const [newCapacityInput, setNewCapacityInput] = useState('');
  const [validatingLoading, setValidatingLoading] = useState(false);
  const [generatingLoading, setGeneratingLoading] = useState(false);
  const [updatingCapacityLoading, setUpdatingCapacityLoading] = useState(false);

  // Modal & Alert States
  const [alertConfig, setAlertConfig] = useState({ isOpen: false, type: 'success', message: '' });
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredData, setFilteredData] = useState(null);
  const [confirmConfig, setConfirmConfig] = useState({ isOpen: false, type: 'primary', title: '', message: '', onConfirm: null });

  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      const init = async () => {
        try {
          const [evs, types] = await Promise.all([
            eventModelService.getAll(),
            peopleService.getTypes()
          ]);
          // Filter to only show active events for assignment
          setEvents(evs.filter(e => e.status === 'active'));
          setPeopleTypes(types);
        } catch (err) {
          console.error('Initialization failed:', err);
        }
      };
      init();
    } else {
      // Reset state on close
      setStep(1);
      setAssignmentMode(null);
      setFile(null);
      setSelectedEventId('');
      setSelectedTypeId('');
      setSchemaFields([]);
      setMapping({});
      setImportedStudents([]);
      setExclusions([]);
    }
  }, [isOpen]);

  const showAlert = (type, message) => {
    setAlertConfig({ isOpen: true, type, message });
  };

  const resetUploadState = () => {
    setFile(null);
    setFileHeaders([]);
    setServerFilePath('');
    setMapping({});
    setImportedStudents([]);
    setExclusions([]);
    setImportSummary(null);
    setSearchTerm('');
    setFilteredData(null);
  };

   useEffect(() => {
    if (step !== 5) {
      setSearchTerm('');
      setFilteredData(null);
    }
  }, [step]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchTerm) {
        try {
          const type = peopleTypes.find(t => t.id === selectedTypeId);
          const results = await peopleService.searchPreview(searchTerm, type?.id);
          setFilteredData(results);
        } catch (error) {
          console.error("Search failed", error);
        }
      } else {
        setFilteredData(null);
      }
    }, 400);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, selectedTypeId]);

  const isStudentType = () => {
     const columns = new Set(schemaFields.map(f => f.column));
     return columns.has('student_id') && columns.has('full_name');
   };

   const isGuestType = () => {
     const columns = new Set(schemaFields.map(f => f.column));
     return columns.has('guest_id') && columns.has('guest_name');
   };

  const proceedToChoiceScreen = async () => {
    if (!selectedEventId || !selectedTypeId) {
      showAlert('error', 'Selection required to continue.');
      return;
    }

    const type = peopleTypes.find(t => t.id === selectedTypeId);
    setLoading(true);
    try {
      const schema = await peopleService.getSchema(type.table_name);
      if (!schema || schema.length === 0) {
        showAlert('error', `Mapping schema unavailable for "${type.type_name}".`);
        return;
      }
      setSchemaFields(schema);
      setStep(2); // Step 2 is now the Choice Screen
    } catch (err) {
      showAlert('error', 'Failed to synchronize table schema.');
    } finally {
      setLoading(false);
    }
  };

  const proceedToUpload = () => {
    resetUploadState();
    setAssignmentMode('upload');
    setStep(3); // Step 3 is the file upload screen
  };

  const proceedToManual = () => {
    setAssignmentMode('manual');
    setStep(3); // Step 3 is also the manual form screen
  };

  const handleManualRegistered = (result, stagedEntries) => {
    if (result.status === 'capacity_exceeded') {
      setConfirmConfig({
        isOpen: true,
        type: 'primary',
        title: 'Capacity Threshold Exceeded',
        message: `The entries exceed available venue slots. Only ${result.remainingCapacity} participants can be added. Proceed anyway?`,
        onConfirm: () => handleManualRegisteredConfirmed(stagedEntries)
      });
      return;
    }

    const insertedEntries = (result.data || stagedEntries).filter(entry => !entry.import_action || entry.import_action === 'inserted');
    // Map result data for the Participation Filtering step (Step 5)
    const normalized = insertedEntries.map((entry, idx) => ({
      student_id: entry.student_id || String(idx + 1),
      full_name: entry.full_name || entry.guest_name || `Entry ${idx + 1}`
    }));
    setImportedStudents(normalized);
    setExclusions([]);
    setImportSummary(result);
    setStep((isStudentType() || isGuestType()) && (result.inserted || 0) > 0 ? 5 : 6);
  };

  const handleManualRegisteredConfirmed = async (stagedEntries) => {
    setConfirmConfig(prev => ({ ...prev, isOpen: false }));
    setLoading(true);
    try {
      const type = peopleTypes.find(t => t.id === selectedTypeId);
      const result = await peopleService.manualRegister({
        eventId: selectedEventId,
        typeId: selectedTypeId,
        typeName: type.type_name,
        data: stagedEntries,
        confirmCapacity: true
      });
      handleManualRegistered(result, stagedEntries);
    } catch (err) {
      showAlert('error', err.message || 'Manual registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;
    resetUploadState();
    setFile(selectedFile);
    
    setLoading(true);
    try {
      const data = await peopleService.uploadPreview(selectedFile);
      setFileHeaders(data.headers);
      setServerFilePath(data.filePath);

      const normalizeMappingText = (value) => String(value || '')
        .trim()
        .toLowerCase()
        .replace(/\b(column|col|field|value|status)\b/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');

      const mappingAliases = {
        exam_issue: 'has_exam_issue',
        examination_issue: 'has_exam_issue',
        academic_issue: 'has_exam_issue',
        finance_issue: 'has_finance_issue',
        financial_issue: 'has_finance_issue',
        payment_issue: 'has_finance_issue'
      };

      const addMappingCandidate = (candidates, value) => {
        const normalised = normalizeMappingText(value);
        if (!normalised) return;

        candidates.add(normalised);

        const tokens = normalised.split('_').filter(Boolean);
        if (tokens.length > 1) {
          candidates.add([...tokens].reverse().join('_'));
          candidates.add([...tokens].sort().join('_'));
          candidates.add(tokens.join(''));
          candidates.add([...tokens].reverse().join(''));
          candidates.add([...tokens].sort().join(''));

          const qualifierTokens = new Set(['name', 'number', 'no', 'num', 'address', 'code']);
          const coreTokens = tokens.filter(token => !qualifierTokens.has(token));
          if (coreTokens.length > 0 && coreTokens.length < tokens.length) {
            candidates.add(coreTokens.join('_'));
            candidates.add([...coreTokens].reverse().join('_'));
            candidates.add([...coreTokens].sort().join('_'));
            candidates.add(coreTokens.join(''));
            candidates.add([...coreTokens].reverse().join(''));
            candidates.add([...coreTokens].sort().join(''));
          }
        }
      };

      const getHeaderMappingCandidates = (header) => {
        const candidates = new Set();
        addMappingCandidate(candidates, header);
        return candidates;
      };

      const getFieldMappingCandidates = (field) => {
        const columnName = normalizeMappingText(field.column);
        const labelName = normalizeMappingText(field.label);
        const candidates = new Set();

        [
          columnName,
          labelName,
          'has_' + columnName,
          columnName.replace(/^has_/, ''),
          labelName.replace(/^has_/, '')
        ].forEach(value => addMappingCandidate(candidates, value));

        if (columnName.endsWith('_id')) {
          const baseName = columnName.replace(/_id$/, '');
          [
            baseName,
            baseName + '_id',
            baseName + 'id',
            baseName + '_name',
            baseName + 'name'
          ].forEach(value => addMappingCandidate(candidates, value));
        }

        if (field.lookupTable) {
          const lookupTable = normalizeMappingText(field.lookupTable);
          const singularLookup = lookupTable.endsWith('ies')
            ? lookupTable.replace(/ies$/, 'y')
            : lookupTable.replace(/s$/, '');
          [
            lookupTable,
            singularLookup,
            singularLookup + '_id',
            singularLookup + 'id',
            singularLookup + '_name',
            singularLookup + 'name'
          ].forEach(value => addMappingCandidate(candidates, value));
        }

        if (field.lookupKey) {
          addMappingCandidate(candidates, field.lookupKey);
        }

        return candidates;
      };

      const initialMapping = {};
      data.headers.forEach(h => {
        const normalised = normalizeMappingText(h);
        const aliasMatch = mappingAliases[normalised];
        if (aliasMatch && schemaFields.some(f => f.column === aliasMatch)) {
          initialMapping[h] = aliasMatch;
          return;
        }

        const headerCandidates = getHeaderMappingCandidates(h);
        const schemaMatch = schemaFields.find(f => {
          const fieldCandidates = getFieldMappingCandidates(f);
          return [...headerCandidates].some(candidate =>
            fieldCandidates.has(candidate) ||
            fieldCandidates.has('has_' + candidate) ||
            candidate === 'has_' + normalizeMappingText(f.column)
          );
        });
        if (schemaMatch) initialMapping[h] = schemaMatch.column;
      });
      setMapping(initialMapping);
      setStep(4); // Step 4 = Column Mapping (upload path only)
    } catch (err) {
      showAlert('error', 'File could not be read. Please check the format.');
    } finally {
      setLoading(false);
    }
  };

  const runImport = async (confirmCapacity = false) => {
    const type = peopleTypes.find(t => t.id === selectedTypeId);
    setLoading(true);
    setConfirmConfig({ ...confirmConfig, isOpen: false });
    
    try {
      const result = await peopleService.importPeople({
        tableName: type.table_name,
        eventId: selectedEventId,
        typeId: selectedTypeId,
        mapping: mapping,
        filePath: serverFilePath,
        typeName: type.type_name,
        confirmCapacity
      });
      
      if (result.status === 'capacity_exceeded') {
        setConfirmConfig({
          isOpen: true,
          type: 'primary',
          title: 'Capacity Limit Reached',
          message: `This file has more people than the event can hold. Only ${result.remainingCapacity} participants can be added. Continue with a partial import?`,
          onConfirm: () => runImport(true)
        });
        return;
      }

      if (isStudentType()) {
        const studentIdKey = Object.keys(mapping).find(k => mapping[k] === 'student_id');
        const nameKey = Object.keys(mapping).find(k => mapping[k] === 'full_name');
        const insertedRows = (result.data || []).filter(row => row.import_action === 'inserted');
        const hasNewlyInserted = insertedRows.length > 0;
        
        const normalized = insertedRows.map(row => ({
          student_id: row[studentIdKey],
          full_name: row[nameKey]
        }));
        
        // AUTO-EXCLUSION INTEGRATION
        const autoExclusions = insertedRows
          .filter(row => row.is_auto_excluded)
          .map(row => ({
            student_id: row[studentIdKey],
            reason: row.exclusion_reason
          }));

        setExclusions(autoExclusions);
        setImportedStudents(normalized);
        setImportSummary(result);
        if (hasNewlyInserted) {
          setStep(5);
        } else {
          await loadBatchValidation(selectedEventId, invitationsPerParticipant);
          setStep(6);
        }
      } else if (isGuestType()) {
        const nameKey = Object.keys(mapping).find(k => mapping[k] === 'guest_name');
        const insertedRows = (result.data || []).filter(row => row.import_action === 'inserted');
        const hasNewlyInserted = insertedRows.length > 0;
        const normalized = insertedRows.map((row) => ({
          student_id: String(row.guest_id), // Use the real ID returned from DB
          full_name: row[nameKey]
        }));
        setImportedStudents(normalized);
        setImportSummary(result);
        if (hasNewlyInserted) {
          setStep(5);
        } else {
          await loadBatchValidation(selectedEventId, invitationsPerParticipant);
          setStep(6);
        }
      } else {
        setImportSummary(result);
        await loadBatchValidation(selectedEventId, invitationsPerParticipant);
        setStep(6);
      }
    } catch (err) {
      console.error('Import Error Details:', err);
      showAlert('error', err.message || 'Import failed.');
    } finally {
      setLoading(false);
    }
  };

  const loadBatchValidation = async (overrideEventId, overrideMultiplier) => {
    const targetEventId = overrideEventId || selectedEventId;
    const targetMultiplier = overrideMultiplier !== undefined ? overrideMultiplier : invitationsPerParticipant;
    if (!targetEventId) return;
    setValidatingLoading(true);
    try {
      const res = await invitationService.validateBatchCapacity(targetEventId, targetMultiplier);
      setValidationData(res);
      setNewCapacityInput(res.capacity || 0);
    } catch (err) {
      showAlert('error', err.message || 'Could not validate capacity.');
    } finally {
      setValidatingLoading(false);
    }
  };

  const handleInlineCapacityUpdate = async () => {
    if (!selectedEventId || !newCapacityInput || isNaN(newCapacityInput)) return;
    setUpdatingCapacityLoading(true);
    try {
      await eventModelService.updateCapacity(selectedEventId, parseInt(newCapacityInput, 10));
      showAlert('success', `Event capacity updated to ${newCapacityInput}.`);
      await loadBatchValidation(selectedEventId, invitationsPerParticipant);
    } catch (err) {
      showAlert('error', err.message || 'Failed to update capacity.');
    } finally {
      setUpdatingCapacityLoading(false);
    }
  };

  const handleGenerateInvitations = async () => {
    if (!validationData || !validationData.isMatched) return;
    setGeneratingLoading(true);
    try {
      const res = await invitationService.generateBatchInvitations(selectedEventId, invitationsPerParticipant);
      showAlert('success', `Successfully generated ${res.data?.totalGenerated || 0} invitations!`);
      setStep(7); // Final completion step
    } catch (err) {
      showAlert('error', err.message || 'Invitation generation failed.');
    } finally {
      setGeneratingLoading(false);
    }
  };

  const finalizeParticipation = async () => {
    const includedCount = importedStudents.length - exclusions.length;
    const excludedCount = exclusions.length;

    setConfirmConfig({
      isOpen: true,
      type: 'primary',
      title: 'Save Participant List',
      message: `This will add ${includedCount} participants and record ${excludedCount} exclusions. Do you want to continue?`,
      onConfirm: async () => {
        setConfirmConfig(prev => ({ ...prev, isOpen: false }));
        setLoading(true);
        try {
          const type = peopleTypes.find(t => t.id === selectedTypeId);
          await peopleService.processParticipation({
            eventId: selectedEventId,
            studentData: importedStudents, // Original manifest defines the scope
            exclusions: exclusions,
            typeId: selectedTypeId,
            typeName: type?.type_name
          });
          showAlert('success', 'Participant list saved! Proceeding to Divide Invitations & Capacity Validation.');
          await loadBatchValidation(selectedEventId, invitationsPerParticipant);
          setStep(6); // Step 6 = Divide Invitations & Capacity Validation
        } catch (err) {
          showAlert('error', err.message || 'Could not save participant list.');
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const handleFinalSave = () => {
    // Commented out completion alert popup on Done click as requested
    /*
    if (!importSummary) return onClose();

    const summary = importSummary.summary || importSummary;
    const inserted = Number(summary.inserted || 0);
    const updated = Number(summary.updated || 0);
    const unchanged = Number(summary.unchanged || 0);
    const duplicates = Number(summary.duplicatesSkipped || 0);
    const capacitySkipped = Number(summary.capacitySkipped || 0);
    const skipped = duplicates + capacitySkipped;
    const message = inserted === 0 && updated === 0 && (unchanged > 0 || duplicates > 0)
      ? 'No changes made - all records are already up to date.'
      : `Import completed - ${inserted} added, ${updated} updated, ${unchanged} unchanged, ${skipped} skipped.`;

    setAlertConfig({
      isOpen: true,
      type: (inserted > 0 || updated > 0) ? 'success' : 'warning',
      message,
      isFinal: true
    });
    */
    onClose();
  };

  const toggleExclusion = (studentId) => {
    setExclusions(prev => {
      const exists = prev.find(e => e.student_id === studentId);
      if (exists) {
        return prev.filter(e => e.student_id !== studentId);
      } else {
        return [...prev, { student_id: studentId, reason: 'Finance issue' }];
      }
    });
  };

  const updateReason = (studentId, reason) => {
    setExclusions(prev => prev.map(e => 
      e.student_id === studentId ? { ...e, reason } : e
    ));
  };

  if (!isOpen) return null;

  const isAdvanced = isStudentType() || isGuestType();
  const isUploadMode = assignmentMode === 'upload';

  // Display step mapping:
  // Upload path (steps 1,2,3,4,5,6) maps to display (1,1,2,3,4,5)
  // Manual path (steps 1,2,3,5,6) maps to display (1,1,2,3,4)
  const getDisplayStep = () => {
    if (step <= 2) return 1;
    if (isUploadMode || assignmentMode === null) return step - 1;
    if (step === 3) return 2;
    if (step === 5) return 3;
    if (step === 6) return 4;
    if (step === 7) return 5;
    return step - 1;
  };
  const totalSteps = isAdvanced
    ? (isUploadMode ? 6 : 5)
    : (isUploadMode ? 5 : 4);
  const displayStep = getDisplayStep();
  const currentStepLabel = Math.min(displayStep, totalSteps);
  const typeLabel = peopleTypes.find(t => t.id === selectedTypeId)?.type_name || 'People';
  const summary = importSummary?.summary || importSummary || {};
  const insertedCount = Number(summary.inserted || 0);
  const updatedCount = Number(summary.updated || 0);
  const unchangedCount = Number(summary.unchanged || 0);
  const duplicateCount = Number(summary.duplicatesSkipped || 0);
  const capacitySkippedCount = Number(summary.capacitySkipped || 0);
  const skippedCount = duplicateCount + capacitySkippedCount;
  
  let importStatusText = `Import completed - ${insertedCount} added, ${updatedCount} updated, ${unchangedCount} unchanged, ${skippedCount} skipped.`;
  if (insertedCount === 0 && updatedCount === 0 && (unchangedCount > 0 || duplicateCount > 0)) {
    importStatusText = 'No changes made - all records are already up to date.';
  }
  const importTitle = (insertedCount > 0 || updatedCount > 0) ? 'Participants updated' : 'No changes applied';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-10 transition-all">
      <div className="absolute inset-0 bg-zinc-900/40  animate-in fade-in" onClick={onClose}></div>

      <div className="relative w-full max-w-4xl bg-white dark:bg-zinc-950 rounded-xl shadow-sm border border-zinc-200 dark:border-zinc-800 flex flex-col overflow-hidden animate-in zoom-in-95 max-h-[90vh]">
        
        {/* ── Modal Header ── */}
        <div className="px-8 py-5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between bg-white dark:bg-zinc-950">
          <div>
            <h2 className="text-xl font-semibold text-zinc-900 dark:text-white tracking-tight">Assign Participants</h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">Add participants to this event.</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* ── Step Indicator ── */}
        <div className="px-8 pt-5 pb-2">
          <div className="flex items-center">
            {Array.from({ length: totalSteps }).map((_, i) => {
              const stepNum = i + 1;
              const isDone = currentStepLabel > stepNum;
              const isActive = currentStepLabel === stepNum;
              const stepLabels = isUploadMode
                ? ['Event & Type', 'Method', 'Upload', 'Map Columns', 'Review', 'Divide Invitations']
                : ['Event & Type', 'Method', 'Register', 'Review', 'Divide Invitations'];
              return (
                <React.Fragment key={stepNum}>
                  <div className="flex flex-col items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-all ${
                      isDone
                        ? 'bg-secondary text-white'
                        : isActive
                        ? 'bg-primary text-white ring-4 ring-primary/20'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400'
                    }`}>
                      {isDone ? (
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      ) : stepNum}
                    </div>
                    <span className={`text-[10px] font-medium mt-1 whitespace-nowrap ${
                      isActive ? 'text-primary' : isDone ? 'text-secondary' : 'text-zinc-400'
                    }`}>{stepLabels[i] || stepNum}</span>
                  </div>
                  {i < totalSteps - 1 && (
                    <div className={`flex-1 h-0.5 mx-2 mb-4 transition-all duration-500 ${
                      currentStepLabel > stepNum ? 'bg-secondary' : 'bg-zinc-200 dark:bg-zinc-700'
                    }`} />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        <div className="overflow-y-auto px-12 pb-12 custom-scrollbar">
          {step === 1 && (
            <div className="space-y-7 animate-in fade-in slide-in-from-bottom-5">

              {/* Event dropdown */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Event</label>
                <div className="relative">
                  <select
                    className="w-full appearance-none bg-white dark:bg-zinc-900 px-4 py-3 pr-10 rounded-lg text-sm text-zinc-900 dark:text-white border border-zinc-300 dark:border-zinc-700 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                    value={selectedEventId}
                    onChange={(e) => {
                      resetUploadState();
                      setSelectedEventId(e.target.value);
                    }}
                  >
                    <option value="">Select event...</option>
                    {events.map(ev => <option key={ev.id} value={ev.id}>{ev.event_name}</option>)}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-zinc-400">
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
                {selectedEventId && (
                  <div className="mt-2 px-3 py-2.5 rounded-lg bg-secondary/8 dark:bg-secondary/15 border border-secondary/20 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-secondary flex-shrink-0" />
                    <span className="text-xs text-secondary font-medium">Seat grouping, invitations, and notifications are handled automatically.</span>
                  </div>
                )}
              </div>

              {/* Participant type cards */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Participant type</label>
                <div className="grid grid-cols-3 gap-3">
                  {peopleTypes.map(type => {
                    const isSelected = selectedTypeId === type.id;
                    const typeIcons = {
                      'Graduate': (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l9-5-9-5-9 5 9 5z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                        </svg>
                      ),
                      'Guest': (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      ),
                      'VIP Guest': (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                        </svg>
                      )
                    };
                    return (
                      <button
                        key={type.id}
                        onClick={() => {
                          resetUploadState();
                          setSchemaFields([]);
                          setSelectedTypeId(type.id);
                        }}
                        className={`relative flex flex-col items-center gap-2.5 p-4 rounded-xl border-2 transition-all text-center ${
                          isSelected
                            ? 'bg-primary/8 dark:bg-primary/20 border-primary text-primary'
                            : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:border-primary/40 hover:bg-zinc-50 dark:hover:bg-zinc-800'
                        }`}
                      >
                        {isSelected && (
                          <span className="absolute top-2 right-2 w-4 h-4 bg-primary rounded-full flex items-center justify-center">
                            <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          </span>
                        )}
                        <span className={`${isSelected ? 'text-primary' : 'text-zinc-400'}`}>
                          {typeIcons[type.type_name] || typeIcons['Guest']}
                        </span>
                        <span className="text-sm font-semibold leading-tight">{type.type_name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                onClick={proceedToChoiceScreen}
                disabled={loading}
                className="w-full bg-primary hover:bg-primary/90 text-white text-sm font-semibold py-3 px-6 rounded-lg shadow-sm shadow-primary/20 active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? 'Loading...' : 'Continue'}
              </button>
            </div>
          )}

          {/* STEP 2: Method Selection */}
          {step === 2 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
              <div>
                <h3 className="text-base font-semibold text-zinc-900 dark:text-white">How do you want to add participants?</h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">Choose an import method for this event.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  onClick={proceedToUpload}
                  className="group flex flex-col items-center gap-4 p-6 rounded-xl border-2 border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-primary hover:bg-primary/4 dark:hover:bg-primary/10 transition-all active:scale-[0.98]"
                >
                  <div className="w-12 h-12 bg-zinc-100 dark:bg-zinc-800 rounded-xl flex items-center justify-center group-hover:bg-primary transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-zinc-500 group-hover:text-white transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <div className="text-center">
                    <span className="block text-sm font-semibold text-zinc-900 dark:text-white">Upload a file</span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 block">Excel or CSV bulk import</span>
                  </div>
                </button>

                <button
                  onClick={proceedToManual}
                  className="group flex flex-col items-center gap-4 p-6 rounded-xl border-2 border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-primary hover:bg-primary/4 dark:hover:bg-primary/10 transition-all active:scale-[0.98]"
                >
                  <div className="w-12 h-12 bg-zinc-100 dark:bg-zinc-800 rounded-xl flex items-center justify-center group-hover:bg-primary transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-zinc-500 group-hover:text-white transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <div className="text-center">
                    <span className="block text-sm font-semibold text-zinc-900 dark:text-white">Add manually</span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 block">Enter participants one by one</span>
                  </div>
                </button>
              </div>

              <button onClick={() => setStep(1)} className="w-full text-sm text-zinc-500 hover:text-primary transition-colors">
                ← Back
              </button>
            </div>
          )}

          {/* STEP 3A: Upload File */}
          {step === 3 && assignmentMode === 'upload' && (
            <div className="space-y-6 animate-in fade-in">
              <div className="text-center">
                <div className="w-16 h-16 bg-zinc-100 dark:bg-zinc-800 rounded-xl mx-auto flex items-center justify-center mb-4 border-2 border-dashed border-zinc-300 dark:border-zinc-700">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                </div>
                <h3 className="text-base font-semibold text-zinc-900 dark:text-white">Upload participant file</h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Supported formats: Excel (.xlsx) or CSV</p>
              </div>
              <label className="block w-full">
                <input type="file" className="hidden" accept=".xlsx,.xls,.csv" onChange={handleFileUpload} />
                <div className="w-full bg-primary hover:bg-primary/90 text-white text-sm font-semibold py-3 px-6 rounded-lg cursor-pointer text-center transition-colors active:scale-[0.98]">
                  {loading ? 'Reading file...' : 'Choose file'}
                </div>
              </label>
              <button onClick={() => setStep(2)} className="w-full text-sm text-zinc-500 hover:text-primary transition-colors">← Back</button>
            </div>
          )}

          {/* STEP 3B: Register New */}
          {step === 3 && assignmentMode === 'manual' && (
            <ManualRegistrationForm
              schemaFields={schemaFields}
              typeName={peopleTypes.find(t => t.id === selectedTypeId)?.type_name || ''}
              typeId={selectedTypeId}
              eventId={selectedEventId}
              onRegistered={handleManualRegistered}
              onBack={() => setStep(2)}
            />
          )}

          {/* STEP 4: Column Mapping */}
          {step === 4 && assignmentMode === 'upload' && (
            <div className="animate-in fade-in">
               <div className="flex justify-between items-center mb-8 px-2">
                 <div className="flex items-center gap-3">
                   <span className="px-5 py-2 bg-zinc-900 dark:bg-zinc-800 text-white text-[0.6rem] font-bold uppercase tracking-widest rounded-full">
                      {Object.keys(mapping).length} / {schemaFields.length} Defined
                   </span>
                   {(() => {
                     const missing = schemaFields.filter(f => f.required && !Object.values(mapping).includes(f.column));
                     if (missing.length > 0) {
                       return <span className="text-[0.6rem] font-bold text-secondary uppercase tracking-widest border border-secondary/20 px-3 py-1 rounded-full bg-secondary/10 dark:bg-secondary/20">⚠️ Required: {missing.map(m => m.label).join(', ')}</span>;
                     }
                     return <span className="text-[0.6rem] font-bold text-secondary uppercase tracking-widest">✅ Valid Mapping Configuration</span>;
                   })()}
                 </div>
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
                 {fileHeaders.map((header) => {
                   const mappedField = schemaFields.find(f => f.column === mapping[header]);
                   const isLookup = mappedField?.type === 'lookup';
                   return (
                     <div key={header} className={`bg-zinc-50 dark:bg-zinc-900/50 p-4 rounded-lg border flex items-center justify-between group transition-all ${
                       isLookup ? 'border-secondary/60 shadow-sm' : 'border-zinc-100 dark:border-zinc-800'
                     }`}>
                        <div className="flex flex-col gap-1">
                          <span className="text-[0.65rem] font-bold text-zinc-900 dark:text-white uppercase tracking-widest">{header}</span>
                          {isLookup && <span className="text-[0.5rem] font-bold text-secondary uppercase tracking-widest">🔗 Resource Link: {mappedField.label}</span>}
                        </div>
                        <select 
                          className="bg-white dark:bg-zinc-950 p-3 rounded-xl text-[0.6rem] font-bold uppercase tracking-widest outline-none border border-zinc-200 dark:border-zinc-800 focus:border-primary transition-all"
                          value={mapping[header] || ''}
                          onChange={(e) => setMapping({...mapping, [header]: e.target.value})}
                         >
                           <option value="">— Skip —</option>
                           {schemaFields.map(field => (
                             <option key={field.column} value={field.column}>
                               {field.label}{field.type === 'lookup' ? ' 🔗' : ''}{field.required ? ' *' : ''}
                               {field.label}{field.required ? ' *' : ''}
                             </option>
                           ))}
                         </select>
                     </div>
                   );
                 })}
               </div>
               <div className="flex space-x-3">
                  <button onClick={() => { resetUploadState(); setStep(3); }} className="flex-1 px-4 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors">Change file</button>
                  {(() => {
                    const missing = schemaFields.filter(f => f.required && !Object.values(mapping).includes(f.column));
                    const isValid = missing.length === 0 && Object.keys(mapping).length > 0;
                     return (
                       <button id="btn-run-import" onClick={() => runImport()} disabled={loading || !isValid} className="flex-2 bg-primary hover:bg-primary/90 text-white text-sm font-semibold py-2.5 px-8 rounded-lg shadow-sm shadow-primary/20 transition-all disabled:opacity-60 disabled:cursor-not-allowed">
                         {loading ? 'Importing...' : 'Import participants'}
                      </button>
                    );
                  })()}
                </div>
            </div>
          )}

          {/* STEP 5: Participation Filtering */}
          {step === 5 && (
            <div className="animate-in fade-in">
              <div className="mb-5 flex justify-between items-end">
                <div>
                  <h3 className="text-base font-semibold text-zinc-900 dark:text-white">Review participants</h3>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">Uncheck anyone who should be excluded.</p>
                </div>
              </div>
              
              <div className="mb-6">
                 <input
                   type="text"
                   value={searchTerm}
                   onChange={(e) => setSearchTerm(e.target.value)}
                   className="block w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
                   placeholder="Search..."
                 />
              </div>

              <div className="card-modern overflow-hidden mb-10 border border-zinc-200 dark:border-zinc-700 shadow-sm">
                <div className="max-h-96 overflow-y-auto custom-scrollbar">
                  <table className="w-full text-left">
                    <thead className="bg-zinc-50 dark:bg-zinc-800/50 border-b border-zinc-200 dark:border-zinc-700 sticky top-0 z-10">
                      <tr className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                         <th className="px-5 py-3 w-14">Include</th>
                         <th className="px-5 py-3">ID</th>
                         <th className="px-5 py-3">Name</th>
                         <th className="px-5 py-3">Exclusion reason</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                      {(() => {
                        const displayData = searchTerm ? (filteredData || []) : importedStudents;
                        if (displayData.length === 0) {
                          return (
                            <tr>
                              <td colSpan={4} className="px-5 py-10 text-center text-sm text-zinc-400">No results found</td>
                            </tr>
                          );
                        }
                        return displayData.map((s) => {
                          const exclusion = exclusions.find(e => e.student_id === s.student_id);
                          const isExcluded = !!exclusion;
                          return (
                            <tr key={s.student_id} className={`transition-colors ${isExcluded ? 'bg-red-50/50 dark:bg-red-900/5' : ''}`}>
                              <td className="px-5 py-3">
                                <input type="checkbox" checked={!isExcluded} onChange={() => toggleExclusion(s.student_id)} className="w-4 h-4 rounded text-primary focus:ring-primary" />
                              </td>
                              <td className="px-5 py-3 text-sm font-medium text-zinc-900 dark:text-white">{s.student_id}</td>
                              <td className="px-5 py-3 text-sm text-zinc-600 dark:text-zinc-300">{s.full_name}</td>
                              <td className="px-5 py-3">
                                {isExcluded && !isGuestType() && (
                                  <select 
                                    value={exclusion.reason}
                                    onChange={(e) => updateReason(s.student_id, e.target.value)}
                                    className="bg-white dark:bg-zinc-950 p-2 rounded-lg text-xs font-medium outline-none border border-zinc-200 dark:border-zinc-800"
                                  >
                                    <option value="Finance issue">Finance issue</option>
                                    <option value="Exam issue">Exam issue</option>
                                  </select>
                                )}
                              </td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex space-x-3">
                <button onClick={() => assignmentMode === 'upload' ? setStep(4) : setStep(3)} className="flex-1 px-4 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors">Back</button>
                <button onClick={finalizeParticipation} disabled={loading} className="flex-2 bg-primary hover:bg-primary/90 text-white text-sm font-semibold py-2.5 px-8 rounded-lg shadow-sm shadow-primary/20 transition-all disabled:opacity-60">
                  {loading ? 'Saving...' : 'Confirm list'}
                </button>
              </div>
            </div>
          )}

          {/* STEP 6: Divide Invitations & Capacity Validation */}
          {step === 6 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-5">
              <div>
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">Divide Invitations & Capacity Validation</h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  Validate that event capacity matches required invitation counts before generating invitations.
                </p>
              </div>

              {validatingLoading ? (
                <div className="py-12 text-center text-sm text-zinc-500">Validating live capacity...</div>
              ) : (
                <>
                  {/* Summary Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
                      <span className="text-xs text-zinc-500 block">Total Eligible</span>
                      <span className="text-2xl font-bold text-zinc-900 dark:text-white mt-1 block">
                        {validationData?.uploadedCount ?? 0}
                      </span>
                      <span className="text-[11px] text-zinc-400">participants</span>
                    </div>

                    <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
                      <span className="text-xs text-zinc-500 block">Event Capacity</span>
                      <span className="text-2xl font-bold text-primary mt-1 block">
                        {validationData?.capacity ?? 0}
                      </span>
                      <span className="text-[11px] text-zinc-400">configured seats</span>
                    </div>

                    <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
                      <span className="text-xs text-zinc-500 block">Total Required Invitations</span>
                      <span className="text-2xl font-bold text-secondary mt-1 block">
                        {validationData?.requiredInvitations ?? 0}
                      </span>
                      <span className="text-[11px] text-zinc-400">
                        {validationData?.uploadedCount || 0} × {invitationsPerParticipant} (1 self + guest)
                      </span>
                    </div>

                    <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
                      <span className="text-xs text-zinc-500 block">Already Generated</span>
                      <span className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1 block">
                        {validationData?.alreadyGenerated ?? 0}
                      </span>
                      <span className="text-[11px] text-zinc-400">
                        {validationData?.pendingCount ?? 0} pending
                      </span>
                    </div>
                  </div>


                  {/* Multiplier & Breakdown */}
                  <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h4 className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Invitations Per Participant</h4>
                        <p className="text-[11px] text-zinc-500">Configurable invitations count (Default: 2 - 1 Self + 1 Guest)</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="number"
                          min="1"
                          max="10"
                          value={invitationsPerParticipant}
                          onChange={(e) => {
                            const val = Math.max(1, parseInt(e.target.value, 10) || 1);
                            setInvitationsPerParticipant(val);
                            loadBatchValidation(selectedEventId, val);
                          }}
                          className="w-20 px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white"
                        />
                        <span className="text-xs text-zinc-500">per person</span>
                      </div>
                    </div>

                    {/* Participant Type Breakdown */}
                    {validationData?.breakdown && validationData.breakdown.length > 0 && (
                      <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800">
                        <h5 className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider mb-2">Participant Type Breakdown</h5>
                        <div className="flex flex-wrap gap-2">
                          {validationData.breakdown.map((item, idx) => (
                            <span key={idx} className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                              {item.count} {item.type_name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Validation Status & Inline Capacity Increase */}
                  {validationData?.isMatched ? (
                    <div className="p-4 rounded-xl bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-800/60 text-green-800 dark:text-green-300 text-xs flex items-center space-x-3">
                      <svg className="w-5 h-5 text-green-600 dark:text-green-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <div>
                        <p className="font-semibold">Validation Passed</p>
                        <p className="mt-0.5">{validationData.message}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 space-y-4">
                      <div className="flex items-start space-x-3 text-xs">
                        <svg className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        <div>
                          <p className="font-semibold text-sm">Capacity Mismatch Warning</p>
                          <p className="mt-1 leading-relaxed">{validationData?.message}</p>
                        </div>
                      </div>

                      {/* Inline Capacity Increase Input */}
                      <div className="pt-3 border-t border-amber-200/60 dark:border-amber-800/60 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                        <div className="flex-1">
                          <label className="text-xs font-semibold text-amber-950 dark:text-amber-100 block mb-1">Increase Event Capacity Inline</label>
                          <input
                            type="number"
                            value={newCapacityInput}
                            onChange={(e) => setNewCapacityInput(e.target.value)}
                            placeholder="Enter new capacity"
                            className="w-full px-3 py-2 border border-amber-300 dark:border-amber-700 rounded-lg text-sm bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />
                        </div>
                        <button
                          onClick={handleInlineCapacityUpdate}
                          disabled={updatingCapacityLoading}
                          className="sm:self-end bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors disabled:opacity-50"
                        >
                          {updatingCapacityLoading ? 'Updating...' : 'Update Capacity & Re-validate'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex space-x-3 pt-2">
                    <button
                      onClick={() => setStep(5)}
                      className="px-5 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                    >
                      Back
                    </button>
                    <button
                      onClick={handleGenerateInvitations}
                      disabled={!validationData?.isMatched || generatingLoading}
                      className="flex-1 bg-primary hover:bg-primary/90 text-white text-sm font-semibold py-2.5 px-8 rounded-lg shadow-sm shadow-primary/20 transition-all disabled:opacity-50"
                    >
                      {generatingLoading ? 'Generating Invitations...' : 'Generate Invitations'}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* STEP 7: Success */}
          {step === 7 && (
            <div className="animate-in zoom-in duration-700 space-y-6">
              <div className="text-center mb-6">
                <div className="w-20 h-20 bg-green-50 dark:bg-green-900/20 rounded-full mx-auto flex items-center justify-center mb-6 border border-green-100 dark:border-green-800">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h3 className="text-2xl font-semibold text-zinc-900 dark:text-white mb-1">Invitations Successfully Generated!</h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">All capacity validation checks passed and batch invitations were created.</p>
              </div>

              <button onClick={handleFinalSave} className="w-full bg-primary hover:bg-primary/90 text-white text-sm font-semibold py-3 rounded-lg shadow-sm shadow-primary/20 transition-colors">Done</button>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal 
        isOpen={confirmConfig.isOpen} 
        title={confirmConfig.title} 
        message={confirmConfig.message} 
        type={confirmConfig.type}
        onClose={() => setConfirmConfig({ ...confirmConfig, isOpen: false })} 
        onConfirm={confirmConfig.onConfirm} 
      />

      <AlertModal 
        isOpen={alertConfig.isOpen} 
        type={alertConfig.type} 
        message={alertConfig.message} 
        onClose={() => {
          setAlertConfig({...alertConfig, isOpen: false});
          if (alertConfig.isFinal) onClose();
        }} 
      />
    </div>
  );
};

export default PeopleAssignmentModal;
