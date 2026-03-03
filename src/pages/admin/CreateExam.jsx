import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { List, HelpCircle, Plus, Save, X, Globe, Calendar, Clock, Check, Mail, MessageSquare, Printer, Search, FileText, ChevronDown } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import ExamPreview from './components/ExamPreview';
import './CreateExam.css';

const ExamSuccess = ({ exam, onAction }) => {
    return (
        <div className="success-container">
            <div className="success-header">
                <div className="success-icon-wrapper">
                    <Check size={36} strokeWidth={3} />
                </div>
                <h2 className="success-title">You've Updated Assessment</h2>
                <p className="success-subtitle">{exam.title}</p>


            </div>

            <div className="details-grid">
                <DetailRow label="Assessment Type" value="Group based assessment" />
                <DetailRow label="Duration" value={`${Math.floor(exam.duration_minutes / 60).toString().padStart(2, '0')}:${(exam.duration_minutes % 60).toString().padStart(2, '0')} (hh:mm)`} />
                <DetailRow label="Show Result in" value="Percentage (0 Decimal)" />
                <DetailRow label="Assessment Availability" value={exam.availability === 'always' ? 'Always available' : `${format(new Date(exam.start_date), 'MMM d, yyyy h:mm a')} - ${format(new Date(exam.end_date), 'MMM d, yyyy h:mm a')}`} />
                <DetailRow label="Assessment Availability Countdown" value={exam.display_countdown ? 'Yes' : 'No'} />
                <DetailRow label="Display Results" value="Show score only" />
                <DetailRow label="Candidate Groups" value="Default" />
                <DetailRow label="Sections" value={exam.exam_sections?.length > 0
                    ? exam.exam_sections.map(s => `${s.section_name || s.section} (${s.question_count})`).join(', ')
                    : 'Default'} />

                <div className="flex justify-end mt-2">
                    <span className="bg-gray-100 text-gray-600 px-3 py-1 rounded text-sm font-semibold border border-gray-200">
                        Total Questions {exam.question_count || 0}
                    </span>
                </div>
            </div>

            <div className="expand-details">
                <Plus size={16} /> Expand
            </div>

            <div className="success-footer-actions">
                <button onClick={() => onAction('new')} className="btn-footer-action btn-footer-primary">
                    <Plus size={18} /> Add New Assessment
                </button>
                <button onClick={() => onAction('list')} className="btn-footer-action">
                    <List size={18} /> Assessment List
                </button>
                <button onClick={() => onAction('edit')} className="btn-footer-action">
                    <FileText size={18} /> Edit Assessment
                </button>
                <button onClick={() => onAction('print')} className="btn-footer-action">
                    <Printer size={18} /> Print Assessment
                </button>
                <button className="btn-footer-action">
                    <ChevronDown size={18} /> Request Pre-Pool
                </button>
                <button onClick={() => onAction('preview')} className="btn-footer-action">
                    <Search size={18} /> Assessment Preview
                </button>
            </div>
        </div>
    );
};

const DetailRow = ({ label, value }) => (
    <div className="detail-row">
        <div className="detail-label">
            <span className="green-arrow">▶</span> {label}
        </div>
        <div className="detail-value">{value}</div>
    </div>
);

const CreateExam = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const isEditMode = !!id;
    const [successMode, setSuccessMode] = useState(false);
    const [createdExam, setCreatedExam] = useState(null);
    const [showPreview, setShowPreview] = useState(false);
    const [previewQuestions, setPreviewQuestions] = useState([]);

    const [formData, setFormData] = useState({
        title: '',
        duration_minutes: 60,
        negative_marks_type: 'none',
        negative_marks_value: 0,
        question_picking_type: 'auto_diff',
        can_submit_before_end: true,
        exam_availability: 'always',
        startDate: new Date().toISOString().split('T')[0],
        startTime: '10:00',
        endDate: new Date().toISOString().split('T')[0],
        endTime: '11:00',
        fixed_time_slot: false,
        display_countdown: false,
        assignment_type: 'groups',

        // Advance Options - Grading & Accessibility
        allow_partial_marks: false,
        show_result_in: 'percentage',
        result_decimal_places: 0,
        result_type: 'pass_fail',
        min_required_score: 50,
        exam_mode: 'test',
        allow_going_back_questions: true,
        allow_going_back_sections: true,
        disability_allowance: 'disable',
        certificate_type: 'do_not_assign',
        retake_policy: 'none',
        retake_count: 2,
        retake_condition_value: 1,
    });

    const [sections, setSections] = useState([]);
    const [selectedSections, setSelectedSections] = useState([]); // Array of { sectionId, sectionName, count }
    const [showSectionDropdown, setShowSectionDropdown] = useState(false);
    const [sectionSearch, setSectionSearch] = useState('');
    const [tempSectionData, setTempSectionData] = useState({ count: '', selectedSections: [] });
    const [showPicker, setShowPicker] = useState(false);

    useEffect(() => {
        fetchSections();
    }, []);

    const fetchSections = async () => {
        try {
            console.log('🔄 Fetching sections...');
            const response = await api.get('/questions/sections/', {
                params: { _t: new Date().getTime() }
            });
            console.log('📦 Sections API Response:', response);
            console.log('📊 Sections Data:', response.data);
            console.log('📊 Sections Results:', response.data.results || response.data);

            const sectionsData = response.data.results || response.data;
            console.log('✅ Total sections fetched:', sectionsData.length);
            console.log('📈 Sections with questions:', sectionsData.filter(s => (s.question_count || 0) > 0).length);

            sectionsData.forEach((section, index) => {
                console.log(`  Section ${index + 1}: ${section.name} - ${section.question_count || 0} questions`);
            });

            setSections(sectionsData);
        } catch (error) {
            console.error("❌ Failed to fetch sections", error);
            console.error("Error details:", error.response || error);
        }
    };

    const [isAdvanceOpen, setIsAdvanceOpen] = useState(false);
    const [activeTab, setActiveTab] = useState('grading');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (id) {
            fetchExamData();
        }
    }, [id]);

    const fetchExamData = async () => {
        try {
            const response = await api.get(`/exams/${id}/`);
            const data = response.data;

            setFormData(prev => ({
                ...prev,
                title: data.title || '',
                duration_minutes: data.duration_minutes || 60,
                negative_marks_type: data.negative_marks_type || 'none',
                negative_marks_value: data.negative_marks_value || 0,
                question_picking_type: data.question_picking_type || 'auto_diff',
                can_submit_before_end: data.can_submit_before_end,
                exam_availability: data.exam_availability || 'always',
                display_countdown: data.display_countdown,
                assignment_type: data.assignment_type || 'groups',
                startDate: data.start_date ? format(new Date(data.start_date), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'),
                startTime: data.start_date ? format(new Date(data.start_date), 'HH:mm') : '10:00',
                endDate: data.end_date ? format(new Date(data.end_date), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'),
                endTime: data.end_date ? format(new Date(data.end_date), 'HH:mm') : '11:00',
                fixed_time_slot: data.fixed_time_slot,
                allow_partial_marks: data.allow_partial_marks,
                show_result_in: data.show_result_in || 'percentage',
                result_decimal_places: data.result_decimal_places || 0,
                result_type: data.result_type || 'pass_fail',
                min_required_score: data.min_required_score || 50,
                exam_mode: data.exam_mode || 'test',
                allow_going_back_questions: data.allow_going_back_questions,
                allow_going_back_sections: data.allow_going_back_sections,
                disability_allowance: data.disability_allowance || 'disable',
                certificate_type: data.certificate_type || 'do_not_assign',
                retake_policy: data.retake_policy || 'none',
                retake_count: data.retake_count || 0,
                retake_condition_value: data.retake_condition_value || 0,
            }));

            if (data.exam_sections && Array.isArray(data.exam_sections)) {
                setSelectedSections(data.exam_sections.map(es => ({
                    sectionId: es.section,
                    sectionName: es.section_name || `Section ${es.section}`,
                    count: es.question_count
                })));
            }
        } catch (error) {
            toast.error("Failed to fetch assessment data");
            console.error(error);
        }
    };

    const handleSave = async () => {
        if (!formData.title) {
            toast.error("Assessment name is required");
            return;
        }

        setIsSubmitting(true);
        try {
            // Robust local date construction
            const parseToISO = (dateStr, timeStr) => {
                const [y, mo, d] = dateStr.split('-').map(Number);
                const [h, mi] = timeStr.split(':').map(Number);
                return new Date(y, mo - 1, d, h, mi).toISOString();
            };

            const startDateTime = parseToISO(formData.startDate, formData.startTime);
            const endDateTime = parseToISO(formData.endDate, formData.endTime);

            const payload = {
                ...formData,
                start_date: formData.exam_availability === 'always' ? new Date().toISOString() : startDateTime,
                end_date: formData.exam_availability === 'always' ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() : endDateTime,
                question_count: 0,
                exam_sections: selectedSections.map(s => ({
                    section: s.sectionId,
                    question_count: parseInt(s.count)
                }))
            };

            let response;
            if (isEditMode) {
                response = await api.patch(`/exams/${id}/`, payload);
                toast.success("Assessment updated successfully!");
            } else {
                response = await api.post('/exams/', payload);
                toast.success("Assessment created successfully!");
            }

            setCreatedExam({
                ...payload,
                ...response.data,
                availability: formData.exam_availability,
                exam_sections: selectedSections.map(s => ({
                    section_name: s.sectionName,
                    question_count: s.count
                }))
            });
            // setSuccessMode(true); // Don't show success screen
            navigate('/admin/exams'); // Go back to list immediately
        } catch (error) {
            toast.error(isEditMode ? "Failed to update assessment" : "Failed to create assessment");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSuccessAction = async (action) => {
        if (action === 'list') navigate('/admin/exams');
        if (action === 'new') {
            setSuccessMode(false);
            setCreatedExam(null);
            setFormData({ ...formData, title: '' });
            navigate('/admin/exams/create');
        }
        if (action === 'edit') {
            setSuccessMode(false);
        }
        if (action === 'print') {
            navigate(`/admin/exams/print/${createdExam.id}`);
        }
        if (action === 'preview') {
            try {
                const response = await api.get(`/exams/${createdExam.id}/questions/`);
                setPreviewQuestions(response.data.results || response.data);
                setShowPreview(true);
            } catch (error) {
                toast.error("Failed to load questions for preview");
            }
        }
    };

    if (successMode && createdExam) {
        return (
            <>
                <ExamSuccess exam={createdExam} onAction={handleSuccessAction} />
                {showPreview && (
                    <ExamPreview
                        exam={createdExam}
                        questions={previewQuestions}
                        onClose={() => setShowPreview(false)}
                    />
                )}
            </>
        );
    }

    return (
        <div className="create-exam-container">
            <div className="create-exam-header">
                <h2 className="ce-page-title">{isEditMode ? 'Edit Assessment' : 'Create New Assessment'}</h2>
                <button onClick={() => navigate('/admin/exams')} className="btn-primary">
                    <List size={18} style={{ marginRight: '8px' }} /> List
                </button>
            </div>

            {/* STEP 1 */}
            <div className="wizard-step">
                <div className="step-indicator">1</div>
                <div className="step-line"></div>

                <div className="step-title">
                    <span className="step-label">Enter</span>
                    <span className="step-desc">exam information</span>
                </div>

                <div className="form-section-content">
                    <div className="form-group input-full-width">
                        <label>Name <HelpCircle size={14} className="info-icon" /></label>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="Add Assessment Name (Max 100 characters)"
                            value={formData.title}
                            onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                        />
                    </div>

                    <div className="form-row-3">
                        <div className="form-group">
                            <label>Duration (HH:MM) <HelpCircle size={14} className="info-icon" /></label>
                            <select
                                className="form-select"
                                value={formData.duration_minutes}
                                onChange={(e) => setFormData(prev => ({ ...prev, duration_minutes: parseInt(e.target.value) }))}
                            >
                                {[...Array(60).keys()].map(m => (
                                    <option key={m + 1} value={m + 1}>
                                        {Math.floor((m + 1) / 60).toString().padStart(2, '0')}:
                                        {((m + 1) % 60).toString().padStart(2, '0')}
                                    </option>
                                ))}
                                <option value={60}>01:00</option>
                                <option value={90}>01:30</option>
                                <option value={120}>02:00</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label>Negative Marks <HelpCircle size={14} className="info-icon" /></label>
                            <select
                                className="form-select"
                                value={formData.negative_marks_type}
                                onChange={(e) => setFormData(prev => ({ ...prev, negative_marks_type: e.target.value }))}
                            >
                                <option value="none">Do not apply</option>
                                <option value="question_bank">Apply from question bank</option>
                                <option value="10">Apply 10% negative marks for this assessment</option>
                                <option value="12.5">Apply 12.5% negative marks for this assessment</option>
                                <option value="20">Apply 20% negative marks for this assessment</option>
                                <option value="25">Apply 25% negative marks for this assessment</option>
                                <option value="26.7">Apply 26.7% negative marks for this assessment</option>
                                <option value="33">Apply 33% negative marks for this assessment</option>
                                <option value="50">Apply 50% negative marks for this assessment</option>
                                <option value="75">Apply 75% negative marks for this assessment</option>
                                <option value="100">Apply 100% negative marks for this assessment</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label>Question Picking <HelpCircle size={14} className="info-icon" /></label>
                            <select
                                className="form-select"
                                value={formData.question_picking_type}
                                onChange={(e) => setFormData(prev => ({ ...prev, question_picking_type: e.target.value }))}
                            >
                                <option value="auto_diff">Auto Pick (Different questions for all candidates)</option>
                                <option value="auto_same">Auto Pick (Same questions for all candidates)</option>
                                <option value="manual">Manual Pick</option>
                            </select>
                        </div>
                    </div>

                    <div className="radio-row">
                        <div className="radio-label-title">Submit the assessment before end of duration</div>
                        <div className="radio-options">
                            <label className="radio-item">
                                <input
                                    type="radio"
                                    name="can_submit_before_end"
                                    checked={formData.can_submit_before_end === true}
                                    onChange={() => setFormData(prev => ({ ...prev, can_submit_before_end: true }))}
                                /> Yes <HelpCircle size={14} />
                            </label>
                            <label className="radio-item">
                                <input
                                    type="radio"
                                    name="can_submit_before_end"
                                    checked={formData.can_submit_before_end === false}
                                    onChange={() => setFormData(prev => ({ ...prev, can_submit_before_end: false }))}
                                /> No <HelpCircle size={14} />
                            </label>
                        </div>
                    </div>

                    <div className="radio-row" style={{ alignItems: 'flex-start' }}>
                        <div className="radio-label-title" style={{ marginTop: '4px' }}>Assessment Availability</div>
                        <div className="flex flex-col gap-4 w-full">
                            <div className="radio-options">
                                <label className="radio-item">
                                    <input
                                        type="radio"
                                        name="availability"
                                        checked={formData.exam_availability === 'always'}
                                        onChange={() => setFormData(prev => ({ ...prev, exam_availability: 'always' }))}
                                    /> Always available <HelpCircle size={14} />
                                </label>
                                <label className="radio-item">
                                    <input
                                        type="radio"
                                        name="availability"
                                        checked={formData.exam_availability === 'specific'}
                                        onChange={() => setFormData(prev => ({ ...prev, exam_availability: 'specific' }))}
                                    /> Available on specific time <HelpCircle size={14} />
                                </label>
                            </div>

                            {/* CONDITIONAL DATE PICKER */}
                            {formData.exam_availability === 'specific' && (
                                <div className="date-time-grid">
                                    <div className="dt-row">
                                        <div className="dt-group">
                                            <label>Start Date</label>
                                            <div className="dt-input-wrapper">
                                                <input
                                                    type="date"
                                                    className="dt-input"
                                                    value={formData.startDate}
                                                    onChange={(e) => {
                                                        const val = e.target.value;
                                                        setFormData(prev => ({ ...prev, startDate: val }));
                                                    }}
                                                />
                                                <Calendar size={16} className="dt-icon" />
                                            </div>
                                        </div>
                                        <div className="dt-group">
                                            <label>Time</label>
                                            <div className="dt-input-wrapper">
                                                <input
                                                    type="time"
                                                    className="dt-input"
                                                    value={formData.startTime}
                                                    onChange={(e) => {
                                                        const val = e.target.value;
                                                        setFormData(prev => ({ ...prev, startTime: val }));
                                                    }}
                                                />
                                                <Clock size={16} className="dt-icon" />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="dt-row">
                                        <div className="dt-group">
                                            <label>End Date</label>
                                            <div className="dt-input-wrapper">
                                                <input
                                                    type="date"
                                                    className="dt-input"
                                                    value={formData.endDate}
                                                    onChange={(e) => {
                                                        const val = e.target.value;
                                                        setFormData(prev => ({ ...prev, endDate: val }));
                                                    }}
                                                />
                                                <Calendar size={16} className="dt-icon" />
                                            </div>
                                        </div>
                                        <div className="dt-group">
                                            <label>Time</label>
                                            <div className="dt-input-wrapper">
                                                <input
                                                    type="time"
                                                    className="dt-input"
                                                    value={formData.endTime}
                                                    onChange={(e) => {
                                                        const val = e.target.value;
                                                        setFormData(prev => ({ ...prev, endTime: val }));
                                                    }}
                                                />
                                                <Clock size={16} className="dt-icon" />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="timezone-info">
                                        <Globe size={16} />
                                        Your TimeZone: (GMT+05:30) Chennai, Kolkata, Mumbai, New Delhi
                                    </div>

                                    <label className="radio-item" style={{ justifyContent: 'center', marginTop: '1rem' }}>
                                        <input
                                            type="checkbox"
                                            checked={formData.fixed_time_slot}
                                            onChange={(e) => setFormData(prev => ({ ...prev, fixed_time_slot: e.target.checked }))}
                                        /> Assessment will finish at the scheduled end time <HelpCircle size={14} />
                                    </label>
                                </div>
                            )}
                        </div>
                    </div>


                    <div className="radio-row">
                        <div className="radio-label-title">Display countdown</div>
                        <div className="radio-options">
                            <label className="radio-item">
                                <input
                                    type="radio"
                                    name="countdown"
                                    checked={formData.display_countdown === true}
                                    onChange={() => setFormData(prev => ({ ...prev, display_countdown: true }))}
                                /> Yes <HelpCircle size={14} />
                            </label>
                            <label className="radio-item">
                                <input
                                    type="radio"
                                    name="countdown"
                                    checked={formData.display_countdown === false}
                                    onChange={() => setFormData(prev => ({ ...prev, display_countdown: false }))}
                                /> No <HelpCircle size={14} />
                            </label>
                        </div>
                    </div>

                </div>
            </div>


            {/* STEP 2 */}
            <div className="wizard-step">
                <div className="step-indicator">2</div>

                <div className="step-title">
                    <span className="step-label">Specify</span>
                    <span className="step-desc">Number of questions. (From Your Question Bank) <HelpCircle size={14} /></span>
                </div>

                <div className="section-specification-area">
                    {showPicker ? (
                        <div className="section-picker-container">

                            <div className="section-picker-fields">
                                <div className="picker-group">
                                    <label>NO OF QUE.</label>
                                    <input
                                        type="number"
                                        className="form-input-light"
                                        value={tempSectionData.count}
                                        onChange={(e) => setTempSectionData({ ...tempSectionData, count: e.target.value })}
                                    />
                                </div>

                                <div className="picker-group" style={{ position: 'relative', flex: 1 }}>
                                    <label>FROM SECTION</label>
                                    <div
                                        className="custom-section-select"
                                        onClick={() => setShowSectionDropdown(!showSectionDropdown)}
                                    >
                                        <span className={tempSectionData.selectedSections.length > 0 ? '' : 'placeholder-text'}>
                                            {tempSectionData.selectedSections.length > 0
                                                ? tempSectionData.selectedSections.map(s => s.name).join(', ')
                                                : 'Select Section'}
                                        </span>
                                        <ChevronDown size={14} className={`select-arrow ${showSectionDropdown ? 'open' : ''}`} />
                                    </div>

                                    {showSectionDropdown && (
                                        <div className="section-select-dropdown">
                                            <div className="dropdown-search">
                                                <input
                                                    type="text"
                                                    placeholder="Search Section"
                                                    value={sectionSearch}
                                                    onChange={(e) => setSectionSearch(e.target.value)}
                                                    onClick={(e) => e.stopPropagation()}
                                                    autoFocus
                                                />
                                            </div>
                                            <div className="dropdown-options" onClick={(e) => e.stopPropagation()}>
                                                <div
                                                    className="dropdown-option"
                                                    onClick={() => {
                                                        const allSelectable = sections.filter(s => (s.question_count || 0) > 0);
                                                        const isAllSelected = tempSectionData.selectedSections.length === allSelectable.length;
                                                        const newSelected = isAllSelected ? [] : allSelectable.map(s => ({ id: s.id, name: s.name, count: s.question_count }));
                                                        const totalAvailable = newSelected.reduce((sum, s) => sum + (s.count || 0), 0);

                                                        setTempSectionData({
                                                            ...tempSectionData,
                                                            selectedSections: newSelected,
                                                            count: totalAvailable > 0 ? totalAvailable.toString() : ''
                                                        });
                                                    }}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={tempSectionData.selectedSections.length === sections.filter(s => (s.question_count || 0) > 0).length && sections.filter(s => (s.question_count || 0) > 0).length > 0}
                                                        readOnly
                                                        style={{ marginRight: '10px' }}
                                                    />
                                                    Select All
                                                </div>
                                                {sections.filter(s => s.name.toLowerCase().includes(sectionSearch.toLowerCase()) && (s.question_count || 0) > 0).map(section => {
                                                    const isSelected = tempSectionData.selectedSections.some(s => s.id === section.id);
                                                    return (
                                                        <div
                                                            key={section.id}
                                                            className={`dropdown-option ${isSelected ? 'selected' : ''}`}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                let newSelected;
                                                                if (isSelected) {
                                                                    newSelected = tempSectionData.selectedSections.filter(s => s.id !== section.id);
                                                                } else {
                                                                    newSelected = [...tempSectionData.selectedSections, { id: section.id, name: section.name, count: section.question_count }];
                                                                }

                                                                // Calculate total questions from selected sections
                                                                const totalAvailable = newSelected.reduce((sum, s) => sum + (s.count || 0), 0);

                                                                setTempSectionData({
                                                                    ...tempSectionData,
                                                                    selectedSections: newSelected,
                                                                    count: totalAvailable > 0 ? totalAvailable.toString() : ''
                                                                });
                                                            }}
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                checked={isSelected}
                                                                readOnly
                                                                style={{ marginRight: '10px' }}
                                                            />
                                                            {section.name}({section.question_count || 0})
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <button
                                    className="btn-section-add"
                                    onClick={() => {
                                        if (tempSectionData.selectedSections.length === 0 || !tempSectionData.count) {
                                            toast.warning("Please select at least one section and enter question count");
                                            return;
                                        }

                                        // Logical Fix: If the number in the box matches the sum of available questions,
                                        // use individual counts for each. Otherwise, apply the value in the box to all.
                                        const totalAvailable = tempSectionData.selectedSections.reduce((sum, s) => sum + (s.count || 0), 0);
                                        const useIndividualAvailable = tempSectionData.selectedSections.length > 1 && tempSectionData.count === totalAvailable.toString();

                                        const newSectionsToAdd = tempSectionData.selectedSections
                                            .filter(tempS => !selectedSections.some(s => s.sectionId === tempS.id))
                                            .map(tempS => ({
                                                sectionId: tempS.id,
                                                sectionName: tempS.name,
                                                count: useIndividualAvailable ? tempS.count : tempSectionData.count
                                            }));

                                        if (newSectionsToAdd.length === 0) {
                                            toast.warning("All selected sections are already added");
                                            return;
                                        }

                                        setSelectedSections([...selectedSections, ...newSectionsToAdd]);
                                        setTempSectionData({ count: '', selectedSections: [] });
                                        setShowSectionDropdown(false);
                                    }}
                                >
                                    Add
                                </button>
                                <button
                                    className="btn-section-cancel"
                                    onClick={() => {
                                        setTempSectionData({ count: '', selectedSections: [] });
                                        setShowPicker(false);
                                        setShowSectionDropdown(false);
                                    }}
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    ) : (
                        <button className="btn-gray-outline" onClick={() => setShowPicker(true)}>
                            <span style={{ borderRight: '1px solid #ccc', paddingRight: '12px', marginRight: '12px' }}>+</span> Specify & Add
                        </button>
                    )}

                    {selectedSections.length > 0 && (
                        <div className="selected-sections-list">
                            {selectedSections.map((s, idx) => (
                                <div key={idx} className="section-badge">
                                    <span className="badge-text"><strong>{s.sectionName}</strong>: {s.count} questions</span>
                                    <X
                                        size={14}
                                        className="badge-remove"
                                        onClick={() => setSelectedSections(selectedSections.filter((_, i) => i !== idx))}
                                    />
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>



            <div className="footer-actions">
                <button className="btn-save-exam" onClick={handleSave} disabled={isSubmitting}>
                    <Save size={18} /> {isSubmitting ? 'Saving...' : 'Save this assessment'}
                </button>
                <button className="btn-cancel" onClick={() => navigate('/admin/exams')}>
                    <X size={18} /> Cancel
                </button>

            </div>
        </div>
    );
};

export default CreateExam;
