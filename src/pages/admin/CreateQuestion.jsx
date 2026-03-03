import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight,
    Image, Link, List, Save, X, Plus, ChevronDown, ChevronRight,
    Outdent, Indent, Sigma, Subscript, Superscript, Video,
    FileUp, FileText, Code, Table, Terminal, Type, HelpCircle
} from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import RichTextEditor from '../../components/RichTextEditor';
import './CreateQuestion.css';

const CreateQuestion = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const [questionType, setQuestionType] = useState('mcq_single');
    const [section, setSection] = useState('default');
    const [difficulty, setDifficulty] = useState('easy');
    const [questionText, setQuestionText] = useState('');
    const [options, setOptions] = useState([
        { id: 'A', text: '', isCorrect: false },
        { id: 'B', text: '', isCorrect: false },
        { id: 'C', text: '', isCorrect: false },
        { id: 'D', text: '', isCorrect: false }
    ]);
    const [explanation, setExplanation] = useState('');
    const [showExplanation, setShowExplanation] = useState(false);
    const [marks, setMarks] = useState(1);
    const [negativeMarks, setNegativeMarks] = useState(0);
    const [answerOptionType, setAnswerOptionType] = useState('A,B,C,D');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showAdvanced, setShowAdvanced] = useState(false);

    const [sections, setSections] = useState([]);
    const [activeModal, setActiveModal] = useState(null);
    const [activeTarget, setActiveTarget] = useState(null); // 'question', 'explanation', 'option_A', etc.
    const [modalData, setModalData] = useState({});

    useEffect(() => {
        fetchSections();
        if (id) {
            fetchQuestionData();
        }
    }, [id]);

    const fetchSections = async () => {
        try {
            const response = await api.get('/questions/sections/', {
                params: { _t: new Date().getTime() }
            });
            setSections(response.data.results || response.data);
        } catch (error) {
            console.error("Failed to load sections", error);
        }
    };

    // Update options when question type changes
    useEffect(() => {
        if (questionType === 'true_false') {
            setOptions([
                { id: 'A', text: 'True', isCorrect: false },
                { id: 'B', text: 'False', isCorrect: false }
            ]);
        } else if (questionType === 'yes_no') {
            setOptions([
                { id: 'A', text: 'Yes', isCorrect: false },
                { id: 'B', text: 'No', isCorrect: false }
            ]);

        } else if (!id && options.length === 2 && (options[0].text === 'True' || options[0].text === 'Yes')) {
            // Reset to default MCQ options when switching from True/False or Yes/No
            setOptions([
                { id: 'A', text: '', isCorrect: false },
                { id: 'B', text: '', isCorrect: false },
                { id: 'C', text: '', isCorrect: false },
                { id: 'D', text: '', isCorrect: false }
            ]);
        }
    }, [questionType]);

    const fetchQuestionData = async () => {
        try {
            const response = await api.get(`/questions/${id}/`);
            const q = response.data;
            setQuestionText(q.question_text);
            setQuestionType(q.question_type === 'mcq_multiple' ? 'mcq_multi' : q.question_type);
            setSection(q.section_name || 'default');
            setDifficulty(q.difficulty || 'easy');
            setMarks(parseFloat(q.marks) || 1);
            setNegativeMarks(parseFloat(q.negative_marks) || 0);
            setExplanation(q.explanation || '');

            if (q.explanation) {
                setShowExplanation(true);
            }

            if (q.options && q.options.length > 0) {
                const labels = ['A', 'B', 'C', 'D', 'E', 'F'];
                setOptions(q.options.map((opt, idx) => ({
                    id: labels[idx] || (idx + 1).toString(),
                    text: opt.option_text,
                    isCorrect: opt.is_correct
                })));
            }
        } catch (error) {
            toast.error("Failed to load question details");
        }
    };



    const handleOptionChange = (id, field, value) => {
        setOptions(prev => prev.map(opt => {
            if (opt.id === id) {
                return { ...opt, [field]: value };
            }
            // For single choice, if setting correct, uncheck others
            if (field === 'isCorrect' && value === true && questionType === 'mcq_single') {
                return { ...opt, isCorrect: false };
            }
            return opt;
        }));
    };



    const handleAddOption = () => {
        const nextLabel = String.fromCharCode(65 + options.length); // Next alphabet
        setOptions([...options, { id: nextLabel, text: '', isCorrect: false }]);
    };

    const handleRemoveOption = (id) => {
        if (options.length <= 2) {
            toast.warning("A question must have at least 2 options");
            return;
        }
        const updatedOptions = options.filter(opt => opt.id !== id);
        // Re-label IDs to maintain A, B, C, D order
        const reLabeledOptions = updatedOptions.map((opt, idx) => ({
            ...opt,
            id: String.fromCharCode(65 + idx)
        }));
        setOptions(reLabeledOptions);
    };

    const getOptionLabel = (index) => {
        if (answerOptionType === '1,2,3,4') return (index + 1).toString();
        if (answerOptionType === 'i,ii,iii,iv') {
            const roman = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];
            return roman[index] || (index + 1).toString();
        }
        return String.fromCharCode(65 + index); // A, B, C...
    };

    const handleSave = async (redirect = true) => {
        // Validation
        if (!questionText || questionText.trim() === '' || questionText === '<p><br></p>') {
            toast.error("Question text is required");
            return;
        }

        const mcqTypes = ['mcq_single', 'mcq_dropdown', 'mcq_multi', 'true_false', 'yes_no'];
        if (mcqTypes.includes(questionType)) {
            const hasCorrect = options.some(opt => opt.isCorrect && opt.text.trim() !== '');
            if (!hasCorrect) {
                toast.error("Please select a correct answer");
                return;
            }
        }

        setIsSubmitting(true);
        try {
            // Map types to backend choices if needed
            const mappedType = questionType === 'mcq_multi' ? 'mcq_multiple' : questionType;

            // Prepare payload
            const payload = {
                question_text: questionText,
                question_type: mappedType,
                section_name: section,
                difficulty: difficulty,
                marks: marks,
                negative_marks: negativeMarks,
                explanation: explanation,
                options: options
                    .filter(opt => opt.text.trim() !== '') // Remove empty options
                    .map(opt => ({
                        option_text: opt.text,
                        is_correct: opt.isCorrect
                    }))
            };

            if (id) {
                await api.put(`/questions/${id}/`, payload);
                toast.success("Question updated successfully!");
            } else {
                await api.post('/questions/', payload);
                toast.success("Question created successfully!");
            }

            if (redirect) {
                navigate('/admin/questions');
            } else {
                // Reset for new
                setQuestionText('');
                setOptions(options.map(o => ({ ...o, text: '', isCorrect: false })));
                toast.info("Ready for next question");
            }
        } catch (error) {
            toast.error("Failed to save question");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="create-question-container">
            <div className="question-form-header">
                <h2 className="q-page-title">{id ? 'Edit Question' : 'Add New Question'}</h2>
                <button onClick={() => navigate('/admin/questions')} className="btn-primary">
                    <List size={18} style={{ marginRight: '8px' }} /> List
                </button>
            </div>

            <div className="form-grid-row">
                <div className="dropdown-group">
                    <label>Question Type</label>
                    <select
                        className="dropdown-select"
                        value={questionType}
                        onChange={(e) => setQuestionType(e.target.value)}
                    >
                        <option value="mcq_single">Multiple Choice (Radiobutton)</option>
                        <option value="mcq_dropdown">Multiple Choice (Dropdown)</option>
                        <option value="mcq_multi">Multiple Correct</option>
                        <option value="drag_match">Drag and Match</option>
                        <option value="true_false">True / False</option>
                        <option value="yes_no">Yes / No</option>
                    </select>
                </div>
                <div className="dropdown-group">
                    <label>Section</label>
                    <select
                        className="dropdown-select"
                        value={section}
                        onChange={(e) => setSection(e.target.value)}
                    >
                        <option value="default">Default</option>
                        {sections.map(s => (
                            <option key={s.id} value={s.name}>{s.name}</option>
                        ))}
                    </select>
                </div>
                <div className="dropdown-group">
                    <label>Difficulty</label>
                    <select
                        className="dropdown-select"
                        value={difficulty}
                        onChange={(e) => setDifficulty(e.target.value)}
                    >
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                    </select>
                </div>
            </div>

            <div className="input-group" style={{ marginBottom: '2rem' }}>
                <label style={{ marginBottom: '0.5rem', display: 'block', fontWeight: '600' }}>Question</label>
                <RichTextEditor
                    value={questionText}
                    onChange={setQuestionText}
                    placeholder="Enter your question here..."
                    toolbar="full"
                />
            </div>

            {/* Dynamic Answer Section based on Question Type */}
            {['mcq_single', 'mcq_dropdown', 'mcq_multi', 'true_false', 'yes_no'].includes(questionType) && (
                <>
                    <label style={{ marginBottom: '1rem', display: 'block', fontWeight: '600' }}>Answers</label>
                    <div className="answers-grid">
                        {options.map((opt, index) => (
                            <div key={opt.id} className="answer-box">
                                <div className="answer-header">
                                    <span className="answer-label">{getOptionLabel(index)}</span>
                                    <input
                                        type={['mcq_multi'].includes(questionType) ? 'checkbox' : 'radio'}
                                        name="correct_option"
                                        checked={opt.isCorrect}
                                        onChange={(e) => handleOptionChange(opt.id, 'isCorrect', e.target.checked)}
                                        style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                                    />
                                    <div style={{ flex: 1 }}></div>
                                    {!['true_false', 'yes_no'].includes(questionType) && (
                                        <button
                                            className="toolbar-btn text-red-500"
                                            onClick={() => handleRemoveOption(opt.id)}
                                            title="Remove Option"
                                        >
                                            <X size={18} />
                                        </button>
                                    )}
                                </div>
                                <RichTextEditor
                                    value={opt.text}
                                    onChange={(content) => handleOptionChange(opt.id, 'text', content)}
                                    placeholder={`Type answer for option ${getOptionLabel(index)}...`}
                                    toolbar="simple"
                                    className="rte-answer"
                                />
                            </div>
                        ))}
                    </div>

                    {!['true_false', 'yes_no'].includes(questionType) && (
                        <button
                            className="add-option-small-btn"
                            onClick={handleAddOption}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                background: 'none',
                                border: 'none',
                                color: 'var(--brand-color, #652b32)',
                                fontWeight: '600',
                                fontSize: '0.9rem',
                                cursor: 'pointer',
                                marginBottom: '1.5rem',
                                padding: '4px 8px',
                                borderRadius: '4px'
                            }}
                            onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'rgba(101, 43, 50, 0.05)'}
                            onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        >
                            <Plus size={18} /> Add More Option
                        </button>
                    )}
                </>
            )}





            {/* Drag and Match (similar to matching) */}
            {questionType === 'drag_match' && (
                <div className="input-group" style={{ marginBottom: '2rem' }}>
                    <label style={{ marginBottom: '0.5rem', display: 'block', fontWeight: '600' }}>Drag and Match Items</label>
                    <p style={{ fontSize: '0.9rem', color: '#6b7280', marginBottom: '1rem' }}>
                        Students will drag items from the left to match with items on the right.
                    </p>
                    {options.map((opt, index) => (
                        <div key={opt.id} style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', alignItems: 'center' }}>
                            <span style={{ fontWeight: '600', minWidth: '30px' }}>{getOptionLabel(index)}.</span>
                            <input
                                type="text"
                                className="dropdown-select"
                                placeholder="Draggable item"
                                value={opt.text || ''}
                                onChange={(e) => handleOptionChange(opt.id, 'text', e.target.value)}
                                style={{ flex: 1 }}
                            />
                            <span style={{ fontWeight: '600' }}>→</span>
                            <input
                                type="text"
                                className="dropdown-select"
                                placeholder="Target match"
                                value={opt.match || ''}
                                onChange={(e) => handleOptionChange(opt.id, 'match', e.target.value)}
                                style={{ flex: 1 }}
                            />
                            <button
                                className="toolbar-btn text-red-500"
                                onClick={() => handleRemoveOption(opt.id)}
                                title="Remove Item"
                            >
                                <X size={18} />
                            </button>
                        </div>
                    ))}
                    <button
                        className="add-option-small-btn"
                        onClick={handleAddOption}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            background: 'none',
                            border: 'none',
                            color: 'var(--brand-color, #652b32)',
                            fontWeight: '600',
                            fontSize: '0.9rem',
                            cursor: 'pointer',
                            padding: '4px 8px',
                            borderRadius: '4px'
                        }}
                        onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'rgba(101, 43, 50, 0.05)'}
                        onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                        <Plus size={18} /> Add More Item
                    </button>
                </div>
            )}





            <div className="accordion-section">
                <button
                    className="accordion-header"
                    onClick={() => setShowExplanation(!showExplanation)}
                    style={{ borderBottom: showExplanation ? '1px solid var(--gray-200)' : 'none' }}
                >
                    {showExplanation ? <ChevronDown size={18} /> : <Plus size={18} />}
                    Add Explanation
                </button>
                {showExplanation && (
                    <div className="p-4 bg-white">
                        <RichTextEditor
                            value={explanation}
                            onChange={setExplanation}
                            placeholder="Type explanation here... (shown after candidate submits the exam)"
                            toolbar="full"
                            className="rte-explanation"
                        />
                    </div>
                )}
            </div>

            <div className="accordion-section">
                <button
                    className="accordion-header"
                    onClick={() => setShowAdvanced(!showAdvanced)}
                    style={{ borderBottom: showAdvanced ? '1px solid var(--gray-200)' : 'none' }}
                >
                    {showAdvanced ? <ChevronDown size={18} /> : <Plus size={18} />}
                    Advance Options
                </button>
                {showAdvanced && (
                    <div className="form-grid-row" style={{ padding: '1.5rem', background: '#f9fafb', borderRadius: '4px', margin: '0' }}>
                        <div className="dropdown-group">
                            <label style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#6b7280', fontSize: '0.85rem', marginBottom: '8px', fontWeight: '600' }}>
                                Answer Option <HelpCircle size={14} className="text-gray-400" />
                            </label>
                            <select
                                className="dropdown-select"
                                value={answerOptionType}
                                onChange={(e) => setAnswerOptionType(e.target.value)}
                                style={{ background: 'white' }}
                            >
                                <option value="A,B,C,D">A, B, C, D</option>
                                <option value="1,2,3,4">1, 2, 3, 4</option>
                                <option value="i,ii,iii,iv">i, ii, iii, iv</option>
                            </select>
                        </div>
                        <div className="dropdown-group">
                            <label style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#6b7280', fontSize: '0.85rem', marginBottom: '8px', fontWeight: '600' }}>
                                Marks <HelpCircle size={14} className="text-gray-400" />
                            </label>
                            <input
                                type="number"
                                className="dropdown-select"
                                value={marks}
                                onChange={(e) => setMarks(e.target.value)}
                                style={{ background: 'white' }}
                            />
                        </div>
                        <div className="dropdown-group">
                            <label style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#6b7280', fontSize: '0.85rem', marginBottom: '8px', fontWeight: '600' }}>
                                Negative Marks <HelpCircle size={14} className="text-gray-400" />
                            </label>
                            <select
                                className="dropdown-select"
                                value={negativeMarks}
                                onChange={(e) => setNegativeMarks(e.target.value)}
                                style={{ background: 'white' }}
                            >
                                <option value="0">0 %</option>
                                <option value="0.10">10 %</option>
                                <option value="0.125">12.5 %</option>
                                <option value="0.20">20 %</option>
                                <option value="0.25">25 %</option>
                                <option value="0.33">33 %</option>
                                <option value="0.50">50 %</option>
                                <option value="0.75">75 %</option>
                                <option value="1.00">100 %</option>
                            </select>
                        </div>
                    </div>
                )}
            </div>

            <div className="form-footer">
                <div className="action-buttons-row">
                    <button className="btn-primary" onClick={() => handleSave(true)} disabled={isSubmitting}>
                        {isSubmitting ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button className="btn-secondary" onClick={() => navigate('/admin/questions')}>Cancel</button>
                </div>
            </div>

            {/* Rich Text Modals Overlay */}
            {activeModal && (
                <div className="editor-modal-overlay">
                    <div className="editor-modal">
                        <div className="modal-header">
                            <h3>{activeModal === 'special_char' ? 'Special characters' :
                                activeModal === 'image' ? 'Insert/edit image' :
                                    activeModal === 'media' ? 'Insert/edit media' :
                                        activeModal === 'files' ? 'Manage your files' :
                                            activeModal === 'formula' ? 'Insert Formula' :
                                                'Source code'}</h3>
                            <X size={18} style={{ cursor: 'pointer' }} onClick={() => setActiveModal(null)} />
                        </div>
                        <div className="modal-body">
                            {activeModal === 'special_char' && <SpecialCharGrid onSelect={insertContent} />}
                            {activeModal === 'image' && (
                                <div className="space-y-4">
                                    <div className="dialog-form-group">
                                        <label>Source</label>
                                        <div className="dialog-row">
                                            <input type="text" className="dialog-input" placeholder="https://example.com/image.jpg" value={modalData.src || ''} onChange={(e) => setModalData({ ...modalData, src: e.target.value })} />
                                            <button className="file-tool-btn" onClick={() => setActiveModal('files')}><FileUp size={14} /></button>
                                        </div>
                                    </div>
                                    <div className="dialog-form-group">
                                        <label>Image description</label>
                                        <input type="text" className="dialog-input" />
                                    </div>
                                    <div className="dialog-row">
                                        <div className="dialog-form-group">
                                            <label>Dimensions</label>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <input type="text" className="dialog-input" style={{ width: '80px' }} placeholder="600" /> x <input type="text" className="dialog-input" style={{ width: '80px' }} placeholder="400" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                            {activeModal === 'media' && (
                                <div className="space-y-4">
                                    <div className="dialog-form-group">
                                        <label>Source</label>
                                        <div className="dialog-row">
                                            <input type="text" className="dialog-input" placeholder="https://youtube.com/..." value={modalData.src || ''} onChange={(e) => setModalData({ ...modalData, src: e.target.value })} />
                                            <button className="file-tool-btn" onClick={() => setActiveModal('files')}><FileUp size={14} /></button>
                                        </div>
                                    </div>
                                    <div className="dialog-form-group">
                                        <label>Dimensions</label>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <input type="text" className="dialog-input" style={{ width: '80px' }} placeholder="560" /> x <input type="text" className="dialog-input" style={{ width: '80px' }} placeholder="315" />
                                        </div>
                                    </div>
                                </div>
                            )}
                            {activeModal === 'code' && (
                                <div className="space-y-4">
                                    <textarea
                                        className="dialog-input"
                                        style={{ height: '300px', fontFamily: 'monospace' }}
                                        value={modalData.source || ''}
                                        onChange={(e) => setModalData({ source: e.target.value })}
                                    />
                                </div>
                            )}
                            {activeModal === 'files' && (
                                <div className="file-browser">
                                    <div className="file-sidebar">
                                        <div className="folder-item active"><ChevronRight size={14} /> 21279358-e82f-433c-97c1...</div>
                                        <button className="file-tool-btn mt-4 w-full justify-center">Create Folder</button>
                                    </div>
                                    <div className="file-content">
                                        <div className="file-toolbar">
                                            <button className="file-tool-btn" onClick={() => toast.success("Uploading...")}><FileUp size={14} /> Add file</button>
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '250px', color: '#999' }}>
                                            <Image size={48} strokeWidth={1} style={{ marginBottom: '10px' }} />
                                            <p>This folder is empty</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                            {activeModal === 'formula' && (
                                <div className="space-y-4">
                                    <label className="text-sm text-gray-600 mb-2 block">Enter LaTeX formula:</label>
                                    <input type="text" className="dialog-input" style={{ fontFamily: 'monospace' }} placeholder="E = mc^2" value={modalData.formula || ''} onChange={(e) => setModalData({ formula: e.target.value })} />
                                    <div style={{ padding: '40px', background: '#f9f9f9', border: '1px solid #eee', borderRadius: '4px', textAlign: 'center', marginTop: '10px' }}>
                                        <Sigma size={32} style={{ margin: '0 auto 10px', color: '#ccc' }} />
                                        <span style={{ fontSize: '1.25rem', fontStyle: 'italic' }}>{modalData.formula || 'Formula Preview'}</span>
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="modal-footer">
                            <button className="btn-secondary" onClick={() => setActiveModal(null)}>Cancel</button>
                            <button className="btn-primary" onClick={() => {
                                if (activeModal === 'code') {
                                    setTargetValue(activeTarget, modalData.source);
                                    setActiveModal(null);
                                } else if (activeModal === 'image') {
                                    insertContent(`<img src="${modalData.src || 'https://via.placeholder.com/150'}" />`);
                                } else if (activeModal === 'media') {
                                    insertContent(`<video controls src="${modalData.src || ''}"></video>`);
                                } else if (activeModal === 'formula') {
                                    insertContent(`[formula: ${modalData.formula || ''}]`);
                                } else if (activeModal === 'files') {
                                    insertContent(`[file_link]`);
                                }
                            }}>Ok</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const SpecialCharGrid = ({ onSelect }) => {
    const chars = [
        '"', "'", '¢', '€', '£', '¥', '©', '®', '™', '‰', 'µ', '•', '·', '…', "'",
        '§', '¶', 'ß', '‹', '›', '«', '»', '‘', '’', '‚', '“', '”', '„', '†', '‡',
        '•', '…', '‰', '′', '″', '‹', '›', '‾', '⁄', '€', '™', '←', '↑', '→', '↓',
        '↔', '↵', '⇐', '⇑', '⇒', '⇓', '⇔', '∀', '∂', '∃', '∅', '∇', '∈', '∉', '∋',
        '∏', '∑', '−', '∗', '√', '∝', '∞', '∠', '∧', '∨', '∩', '∪', '∫', '∴', '∼',
        '≅', '≈', '≠', '≡', '≤', '≥', '⊂', '⊃', '⊄', '⊆', '⊇', '⊕', '⊗', '⊥', '⋅',
        '⌈', '⌉', '⌊', '⌋', '⟨', '⟩', '◊', '♠', '♣', '♥', '♦', 'α', 'β', 'γ', 'δ', 'ε',
        'ζ', 'η', 'θ', 'ι', 'κ', 'λ', 'μ', 'ν', 'ξ', 'ο', 'π', 'ρ', 'ς', 'σ', 'τ'
    ];
    return (
        <div className="char-grid">
            {chars.map((c, i) => (
                <div key={i} className="char-item" onClick={() => onSelect(c)}>{c}</div>
            ))}
        </div>
    );
};

export default CreateQuestion;
