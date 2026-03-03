import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Save, X, Search, FileText, Upload, CheckCircle, AlertCircle, LayoutGrid, FileUp, Users, Shield } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';
import mammoth from 'mammoth';
import './Settings.css';

const Settings = () => {
    const { user, isAdmin } = useAuth();
    const isTeamLead = user?.user_type === 'tl';

    // --- Section State ---
    const [sections, setSections] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingSection, setEditingSection] = useState(null);
    const [formData, setFormData] = useState({ name: '', description: '' });
    const [isSubmitting, setIsSubmitting] = useState(false);

    // --- Tab State ---
    const [activeTab, setActiveTab] = useState('sections');

    // --- Team Lead State ---
    const [teamLeads, setTeamLeads] = useState([]);
    const [loadingTL, setLoadingTL] = useState(false);
    const [isTLModalOpen, setIsTLModalOpen] = useState(false);
    const [editingTL, setEditingTL] = useState(null);
    const [tlFormData, setTlFormData] = useState({
        username: '',
        email: '',
        first_name: '',
        last_name: '',
        assigned_section: '',
        password: '',
        password_confirm: ''
    });

    // --- Import State ---
    const [importSection, setImportSection] = useState('');
    const [importFile, setImportFile] = useState(null);
    const [importStatus, setImportStatus] = useState('idle'); // idle, parsing, uploading, success, error
    const [importLogs, setImportLogs] = useState([]);
    const [parsedCount, setParsedCount] = useState(0);

    useEffect(() => {
        fetchSections();
    }, []);

    useEffect(() => {
        if (activeTab === 'team_leads') {
            fetchTeamLeads();
        }
    }, [activeTab]);

    // Auto-select section for Team Leads
    useEffect(() => {
        if (isTeamLead && sections.length > 0) {
            setImportSection(sections[0].id);
        }
    }, [isTeamLead, sections]);

    const fetchSections = async () => {
        setLoading(true);
        try {
            const response = await api.get('/questions/sections/', {
                params: { _t: new Date().getTime() }
            });
            setSections(response.data.results || response.data);
        } catch (error) {
            toast.error("Failed to load sections");
        } finally {
            setLoading(false);
        }
    };

    const fetchTeamLeads = async () => {
        setLoadingTL(true);
        try {
            const response = await api.get('/auth/team-leads/');
            setTeamLeads(response.data.results || response.data);
        } catch (error) {
            console.error("Failed to load team leads", error);
            toast.error("Failed to load team leads");
        } finally {
            setLoadingTL(false);
        }
    };

    // --- Section Management Handlers ---
    const handleOpenModal = (section = null) => {
        if (section) {
            setEditingSection(section);
            setFormData({ name: section.name, description: section.description || '' });
        } else {
            setEditingSection(null);
            setFormData({ name: '', description: '' });
        }
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingSection(null);
        setFormData({ name: '', description: '' });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.name.trim()) {
            toast.error("Section name is required");
            return;
        }

        setIsSubmitting(true);
        try {
            if (editingSection) {
                await api.patch(`/questions/sections/${editingSection.id}/`, formData);
                toast.success("Section updated successfully");
            } else {
                await api.post('/questions/sections/', formData);
                toast.success("Section created successfully");
            }
            fetchSections();
            handleCloseModal();
        } catch (error) {
            toast.error(error.response?.data?.name?.[0] || "Failed to save section");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this section? All questions related to this section will also be permanently deleted.")) return;

        try {
            await api.delete(`/questions/sections/${id}/`);
            toast.success("Section deleted successfully");
            fetchSections();
        } catch (error) {
            toast.error("Failed to delete section");
        }
    };

    // --- Team Lead Management Handlers ---
    const handleOpenTLModal = (tl = null) => {
        if (tl) {
            setEditingTL(tl);
            setTlFormData({
                username: tl.username,
                email: tl.email,
                first_name: tl.first_name || '',
                last_name: tl.last_name || '',
                assigned_section: tl.assigned_section || '',
                password: '',
                password_confirm: ''
            });
        } else {
            setEditingTL(null);
            setTlFormData({
                username: '',
                email: '',
                first_name: '',
                last_name: '',
                assigned_section: '',
                password: '',
                password_confirm: ''
            });
        }
        setIsTLModalOpen(true);
    };

    const handleCloseTLModal = () => {
        setIsTLModalOpen(false);
        setEditingTL(null);
    };

    const handleTLSubmit = async (e) => {
        e.preventDefault();

        // Basic Validation
        if (!tlFormData.username || !tlFormData.email) {
            toast.error("Username and Email are required");
            return;
        }

        if (!editingTL) {
            if (!tlFormData.password || !tlFormData.password_confirm) {
                toast.error("Password is required for new users");
                return;
            }
            if (tlFormData.password !== tlFormData.password_confirm) {
                toast.error("Passwords do not match");
                return;
            }
        }

        setIsSubmitting(true);
        try {
            const payload = {
                username: tlFormData.username,
                email: tlFormData.email,
                first_name: tlFormData.first_name,
                last_name: tlFormData.last_name,
                assigned_section: tlFormData.assigned_section || null,
            };

            if (!editingTL) {
                payload.password = tlFormData.password;
                payload.password_confirm = tlFormData.password_confirm;
                payload.user_type = 'tl'; // Explicitly set role
                await api.post('/auth/team-leads/', payload);
                toast.success("Team Lead created successfully");
            } else {
                await api.patch(`/auth/team-leads/${editingTL.id}/`, payload);
                toast.success("Team Lead updated successfully");
            }
            fetchTeamLeads();
            handleCloseTLModal();
        } catch (error) {
            console.error("TL Save Error:", error);
            const msg = error.response?.data?.email?.[0] || error.response?.data?.username?.[0] || "Failed to save Team Lead";
            toast.error(msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleTLDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this Team Lead? They will lose access immediately.")) return;

        try {
            await api.delete(`/auth/team-leads/${id}/`);
            toast.success("Team Lead removed successfully");
            fetchTeamLeads();
        } catch (error) {
            toast.error("Failed to remove Team Lead");
        }
    };

    // --- Search Filtering ---
    const filteredSections = sections.filter(s =>
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.description && s.description.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    // --- Import Handlers ---
    const handleFileChange = (e) => {
        if (!importSection) {
            toast.error("Please select a section first");
            return;
        }
        const file = e.target.files[0];
        if (file && (file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" || file.name.endsWith('.docx'))) {
            setImportFile(file);
            setImportStatus('idle');
            setImportLogs([]);
        } else {
            toast.error("Please upload a .docx file");
        }
    };

    const parseWordDocument = async (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = async (event) => {
                try {
                    const arrayBuffer = event.target.result;
                    const result = await mammoth.extractRawText({ arrayBuffer: arrayBuffer });
                    resolve(result.value);
                } catch (error) {
                    reject(error);
                }
            };
            reader.onerror = (error) => reject(error);
            reader.readAsArrayBuffer(file);
        });
    };

    const parseQuestionsText = (text, addLog) => {
        const cleanText = text.replace(/\u00A0/g, ' ').replace(/\r/g, ' ').replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
        if (addLog) addLog(`Processing text (Total Length: ${cleanText.length} characters)...`);

        const answerRegex = /\b(?:Answer|Correct|Ans|True Answer|Correct Option)[:\s]*([A-D])\b/gi;

        const chunks = [];
        let lastIdx = 0;
        let match;

        while ((match = answerRegex.exec(cleanText)) !== null) {
            const answerLetter = match[1].toUpperCase();
            const chunkText = cleanText.substring(lastIdx, match.index).trim();
            if (chunkText) {
                chunks.push({
                    text: chunkText,
                    answer: answerLetter
                });
            }
            lastIdx = answerRegex.lastIndex;
        }

        if (chunks.length === 0) {
            if (addLog) addLog("❌ No 'Answer: [A-D]' markers found. Please ensure the file has 'Answer: C' after each question.");
            return [];
        }

        if (addLog) addLog(`✅ Identified ${chunks.length} potential questions. Refining...`);

        const questions = [];
        chunks.forEach((chunk, idx) => {
            try {
                const optA_StartSpec = /\bA[\.\)\-]+\s+/i.exec(chunk.text);
                const optB_StartSpec = /\bB[\.\)\-]+\s+/i.exec(chunk.text);
                const optC_StartSpec = /\bC[\.\)\-]+\s+/i.exec(chunk.text);
                const optD_StartSpec = /\bD[\.\)\-]+\s+/i.exec(chunk.text);

                if (optA_StartSpec && optB_StartSpec && optC_StartSpec && optD_StartSpec) {
                    const optA_Start = optA_StartSpec.index;
                    const optB_Start = optB_StartSpec.index;
                    const optC_Start = optC_StartSpec.index;
                    const optD_Start = optD_StartSpec.index;

                    let qTextRaw = chunk.text.substring(0, optA_Start).trim();
                    const qText = qTextRaw.replace(/^\d+[\.\)]\s*/, '').trim();

                    const getOptText = (start, end) => {
                        const raw = chunk.text.substring(start, end).trim();
                        return raw.replace(/^[A-D][\.\)\-]+\s*/i, '').trim();
                    };

                    const options = [
                        { text: getOptText(optA_Start, optB_Start), is_correct: chunk.answer === 'A' },
                        { text: getOptText(optB_Start, optC_Start), is_correct: chunk.answer === 'B' },
                        { text: getOptText(optC_Start, optD_Start), is_correct: chunk.answer === 'C' },
                        { text: getOptText(optD_Start, chunk.text.length), is_correct: chunk.answer === 'D' }
                    ];

                    questions.push({
                        text: qText || "Incomplete Question Text",
                        options: options,
                        type: 'mcq_single',
                        difficulty: 'medium'
                    });
                } else {
                    const missing = [];
                    if (!optA_StartSpec) missing.push('A');
                    if (!optB_StartSpec) missing.push('B');
                    if (!optC_StartSpec) missing.push('C');
                    if (!optD_StartSpec) missing.push('D');
                    if (addLog) addLog(`⚠️ Probable formatting error in Q${idx + 1}: Missing Choice ${missing.join(', ')}. Found text: "${chunk.text.substring(0, 50)}..."`);
                }
            } catch (err) {
                if (addLog) addLog(`❌ Q${idx + 1} Error: ${err.message}`);
            }
        });

        return questions;
    };

    const handleImport = async () => {
        if (!importSection) {
            toast.error("Please select a section");
            return;
        }
        if (!importFile) {
            toast.error("Please select a file");
            return;
        }

        setImportStatus('parsing');
        setImportLogs(["Reading file..."]);

        const addLog = (msg) => setImportLogs(prev => [...prev, msg]);

        try {
            const text = await parseWordDocument(importFile);
            addLog(`File read. Content preview: "${text.substring(0, 50)}..."`);

            const questions = parseQuestionsText(text, addLog);

            if (questions.length === 0) {
                addLog("Error: No questions found after parsing. Dumping first 200 chars for debug:");
                addLog(text.substring(0, 200));
                throw new Error("No questions found in the document. Check console or logs for details.");
            }

            setParsedCount(questions.length);
            addLog(`Found ${questions.length} questions. Start upload...`);
            setImportStatus('uploading');

            let successCount = 0;
            for (let i = 0; i < questions.length; i++) {
                const q = questions[i];
                try {
                    const payload = {
                        question_text: q.text,
                        question_type: q.type,
                        difficulty: q.difficulty,
                        section: importSection,
                        marks: 1,
                        negative_marks: 0,
                        options: q.options.map((opt, idx) => ({
                            option_text: opt.text,
                            is_correct: opt.is_correct
                        }))
                    };

                    await api.post('/questions/', payload);
                    successCount++;
                    addLog(`✅ Q${i + 1} imported.`);
                } catch (err) {
                    addLog(`❌ Q${i + 1} failed: ${err.message}`);
                }
            }

            setImportStatus('success');
            addLog(`Import complete. ${successCount}/${questions.length} success.`);
            toast.success(`Import completed: ${successCount} questions added.`);

        } catch (error) {
            console.error(error);
            setImportStatus('error');
            addLog(`Critical Error: ${error.message}`);
            toast.error(error.message);
        }
    };

    return (
        <div className="settings-container">
            <div className="settings-header-tabs">
                <button
                    className={`tab-btn ${activeTab === 'sections' ? 'active' : ''}`}
                    onClick={() => setActiveTab('sections')}
                >
                    <LayoutGrid size={18} />
                    Manage Sections
                </button>
                {isAdmin && (
                    <button
                        className={`tab-btn ${activeTab === 'team_leads' ? 'active' : ''}`}
                        onClick={() => setActiveTab('team_leads')}
                    >
                        <Users size={18} />
                        Manage Team Leads
                    </button>
                )}
                <button
                    className={`tab-btn ${activeTab === 'import' ? 'active' : ''}`}
                    onClick={() => setActiveTab('import')}
                >
                    <FileUp size={18} />
                    Import Questions
                </button>
            </div>

            <div className="settings-content-full">
                {activeTab === 'sections' && (
                    <div className="section-mgt-card">
                        <div className="card-header">
                            <div className="card-header-main">
                                <h3>Manage Sections</h3>
                                <p>Organize your question bank into categories</p>
                            </div>
                            {!isTeamLead && (
                                <button className="btn-primary" onClick={() => handleOpenModal()}>
                                    <Plus size={18} />
                                    Add Section
                                </button>
                            )}
                        </div>

                        <div className="search-bar-container">
                            <div className="search-input-wrapper">
                                <Search size={18} className="search-icon" />
                                <input
                                    type="text"
                                    placeholder="Search sections..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="sections-list">
                            {loading ? (
                                <div className="loading-state">Loading sections...</div>
                            ) : filteredSections.length === 0 ? (
                                <div className="empty-state">
                                    <p>No sections found</p>
                                </div>
                            ) : (
                                <table className="settings-table">
                                    <thead>
                                        <tr>
                                            <th>Section Name</th>
                                            <th>Description</th>
                                            <th>Questions</th>
                                            {!isTeamLead && <th style={{ textAlign: 'right' }}>Actions</th>}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredSections.map(section => (
                                            <tr key={section.id}>
                                                <td className="font-semibold">{section.name}</td>
                                                <td className="text-gray-500">{section.description || <span className="italic">No description</span>}</td>
                                                <td>
                                                    <span className="count-pill">{section.question_count || 0}</span>
                                                </td>
                                                {!isTeamLead && (
                                                    <td style={{ textAlign: 'right' }}>
                                                        <div className="action-btns">
                                                            <button className="icon-btn edit" onClick={() => handleOpenModal(section)} title="Edit">
                                                                <Edit2 size={16} />
                                                            </button>
                                                            <button className="icon-btn delete" onClick={() => handleDelete(section.id)} title="Delete">
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                )}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 'team_leads' && isAdmin && (
                    <div className="section-mgt-card">
                        <div className="card-header">
                            <div className="card-header-main">
                                <h3>Manage Team Leads</h3>
                                <p>Grant restricted access to section managers</p>
                            </div>
                            <button className="btn-primary" onClick={() => handleOpenTLModal()}>
                                <Plus size={18} />
                                Add Team Lead
                            </button>
                        </div>

                        <div className="sections-list">
                            {loadingTL ? (
                                <div className="loading-state">Loading users...</div>
                            ) : teamLeads.length === 0 ? (
                                <div className="empty-state">
                                    <p>No Team Leads found. Click "Add Team Lead" to create one.</p>
                                </div>
                            ) : (
                                <table className="settings-table">
                                    <thead>
                                        <tr>
                                            <th>User</th>
                                            <th>Assigned Section</th>
                                            <th>Contact</th>
                                            <th style={{ textAlign: 'right' }}>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {teamLeads.map(tl => (
                                            <tr key={tl.id}>
                                                <td>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                        <div style={{
                                                            width: '32px', height: '32px', borderRadius: '50%', backgroundColor: '#f3e8ff',
                                                            color: '#7e22ce', display: 'flex', alignItems: 'center', justifyContent: 'center'
                                                        }}>
                                                            <Shield size={16} />
                                                        </div>
                                                        <div>
                                                            <div className="font-semibold">{tl.first_name} {tl.last_name || ''}</div>
                                                            <div className="text-gray-500 text-sm">{tl.username}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td>
                                                    {tl.assigned_section_name ? (
                                                        <span className="count-pill" style={{ backgroundColor: '#e0f2fe', color: '#0369a1' }}>
                                                            {tl.assigned_section_name}
                                                        </span>
                                                    ) : (
                                                        <span className="text-gray-400 italic">No section assigned</span>
                                                    )}
                                                </td>
                                                <td className="text-gray-600">{tl.email}</td>
                                                <td style={{ textAlign: 'right' }}>
                                                    <div className="action-btns">
                                                        <button className="icon-btn edit" onClick={() => handleOpenTLModal(tl)} title="Edit">
                                                            <Edit2 size={16} />
                                                        </button>
                                                        <button className="icon-btn delete" onClick={() => handleTLDelete(tl.id)} title="Remove Access">
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 'import' && (
                    <div className="import-card">
                        <div className="card-header">
                            <div className="card-header-main">
                                <h3>Import Questions</h3>
                                <p>Upload a Word document (.docx) to bulk create questions.</p>
                            </div>
                        </div>

                        <div className="import-form">
                            <div className="form-group-row">
                                <label>Target Section:</label>
                                {isTeamLead && sections.length > 0 ? (
                                    <div className="read-only-field" style={{ padding: '8px 12px', background: '#f8f9fa', border: '1px solid #ddd', borderRadius: '6px', color: '#555' }}>
                                        {sections[0].name}
                                    </div>
                                ) : (
                                    <select
                                        className="dropdown-select"
                                        value={importSection}
                                        onChange={(e) => setImportSection(e.target.value)}
                                    >
                                        <option value="">Select a Section...</option>
                                        {sections.map(s => (
                                            <option key={s.id} value={s.id}>{s.name}</option>
                                        ))}
                                    </select>
                                )}
                            </div>

                            <div className={`file-upload-area ${!importSection ? 'disabled' : ''}`}>
                                <div
                                    className="file-box"
                                    onClick={() => {
                                        if (!importSection) toast.error("Please select a section first");
                                    }}
                                >
                                    <input
                                        type="file"
                                        id="docx-upload"
                                        accept=".docx"
                                        onChange={handleFileChange}
                                        style={{ display: 'none' }}
                                        disabled={!importSection}
                                    />
                                    <label htmlFor={importSection ? "docx-upload" : ""} className="upload-label">
                                        <div className="upload-icon-wrapper">
                                            {importFile ? <FileText size={40} className="file-icon" /> : <Upload size={40} />}
                                        </div>
                                        {importFile ? (
                                            <div className="file-info">
                                                <span className="filename">{importFile.name}</span>
                                                <span className="filesize">{(importFile.size / 1024).toFixed(1)} KB</span>
                                                <span className="change-file">Click to change</span>
                                            </div>
                                        ) : (
                                            <div className="upload-prompt">
                                                <span className="upload-title">Click to upload Word File</span>
                                                <span className="upload-subtitle">Supported format: .docx</span>
                                            </div>
                                        )}
                                    </label>
                                </div>
                            </div>

                            <div className="format-guide">
                                <h4>Expected File Format:</h4>
                                <pre>
                                    {`1. What is the process of photosynthesis?
A. Process A
B. Process B
C. Process C
D. Process D
Answer: B

2. Next question text...`}
                                </pre>
                            </div>

                            <div className="import-actions">
                                <button
                                    className="btn-primary"
                                    onClick={handleImport}
                                    disabled={!importFile || !importSection || importStatus === 'uploading' || importStatus === 'parsing'}
                                    style={{ width: '100%', padding: '12px', fontSize: '16px' }}
                                >
                                    {importStatus === 'idle' && 'Start Import'}
                                    {importStatus === 'parsing' && 'Parsing Document...'}
                                    {importStatus === 'uploading' && 'Importing Questions...'}
                                    {importStatus === 'success' && 'Import Complete!'}
                                    {importStatus === 'error' && 'Retry Import'}
                                </button>
                            </div>

                            {importLogs.length > 0 && (
                                <div className="import-console">
                                    <div className="console-header">Import Logs</div>
                                    <div className="console-body">
                                        {importLogs.map((log, idx) => (
                                            <div key={idx} className="log-entry">{log}</div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Modal for Add/Edit Section */}
            {isModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3>{editingSection ? 'Edit Section' : 'Add New Section'}</h3>
                            <button onClick={handleCloseModal} className="close-btn"><X size={20} /></button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="modal-body">
                                <div className="form-group">
                                    <label>Section Name*</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        placeholder="e.g. Mathematics, General Knowledge"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        required
                                        autoFocus
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Description</label>
                                    <textarea
                                        className="form-input"
                                        placeholder="Optional description for this section..."
                                        rows="3"
                                        value={formData.description}
                                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    ></textarea>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn-secondary" onClick={handleCloseModal}>Cancel</button>
                                <button type="submit" className="btn-primary" disabled={isSubmitting}>
                                    <Save size={18} />
                                    {isSubmitting ? 'Saving...' : (editingSection ? 'Update Section' : 'Create Section')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal for Add/Edit Team Lead */}
            {isTLModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3>{editingTL ? 'Edit Team Lead' : 'Add New Team Lead'}</h3>
                            <button onClick={handleCloseTLModal} className="close-btn"><X size={20} /></button>
                        </div>
                        <form onSubmit={handleTLSubmit}>
                            <div className="modal-body">
                                <div className="form-group">
                                    <label>Username*</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={tlFormData.username}
                                        onChange={(e) => setTlFormData({ ...tlFormData, username: e.target.value })}
                                        required
                                        disabled={!!editingTL} // Cannot change username on edit usually
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Email Address*</label>
                                    <input
                                        type="email"
                                        className="form-input"
                                        value={tlFormData.email}
                                        onChange={(e) => setTlFormData({ ...tlFormData, email: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="form-group" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                    <div>
                                        <label>First Name</label>
                                        <input
                                            type="text"
                                            className="form-input"
                                            value={tlFormData.first_name}
                                            onChange={(e) => setTlFormData({ ...tlFormData, first_name: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label>Last Name</label>
                                        <input
                                            type="text"
                                            className="form-input"
                                            value={tlFormData.last_name}
                                            onChange={(e) => setTlFormData({ ...tlFormData, last_name: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label>Assigned Section (Restricted Scope)*</label>
                                    <select
                                        className="dropdown-select"
                                        value={tlFormData.assigned_section}
                                        onChange={(e) => setTlFormData({ ...tlFormData, assigned_section: e.target.value })}
                                        required
                                    >
                                        <option value="">Select a Section...</option>
                                        {sections.map(s => (
                                            <option key={s.id} value={s.id}>{s.name}</option>
                                        ))}
                                    </select>
                                    <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>
                                        This user will ONLY see data related to this section.
                                    </div>
                                </div>

                                {!editingTL && (
                                    <>
                                        <div className="form-group">
                                            <label>Password*</label>
                                            <input
                                                type="password"
                                                className="form-input"
                                                value={tlFormData.password}
                                                onChange={(e) => setTlFormData({ ...tlFormData, password: e.target.value })}
                                                required
                                                minLength={6}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label>Confirm Password*</label>
                                            <input
                                                type="password"
                                                className="form-input"
                                                value={tlFormData.password_confirm}
                                                onChange={(e) => setTlFormData({ ...tlFormData, password_confirm: e.target.value })}
                                                required
                                                minLength={6}
                                            />
                                        </div>
                                    </>
                                )}
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn-secondary" onClick={handleCloseTLModal}>Cancel</button>
                                <button type="submit" className="btn-primary" disabled={isSubmitting}>
                                    <Save size={18} />
                                    {isSubmitting ? 'Saving...' : (editingTL ? 'Update User' : 'Create User')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Settings;
