import { useState, useRef, useEffect } from 'react';
import { X, Copy, Globe, Lock, Users, Send } from 'lucide-react';
import api from '../../../services/api';
import { toast } from 'react-toastify';
import './ExamLinkConfig.css';

const ExamLinkConfig = ({ exam, onClose }) => {
    const [config, setConfig] = useState({
        is_active: exam.is_active,
        access_mode: exam.access_mode || 'private',
        access_password: exam.access_password || ''
    });

    // Construct the public link - use exam_code for public access
    const examLink = `${window.location.protocol}//${window.location.host}/candidate/quiz/${exam.exam_code}`;

    const copyToClipboard = () => {
        navigator.clipboard.writeText(examLink);
        toast.success("Exam link copied to clipboard!");
    };

    const handleSave = async () => {
        if (config.access_mode === 'password' && !config.access_password.trim()) {
            toast.error("Please enter an access password for the exam");
            return;
        }

        try {
            await api.patch(`/exams/${exam.id}/`, config);
            toast.success("Exam configuration updated!");
            onClose();
        } catch (error) {
            toast.error("Failed to update configuration");
        }
    };

    return (
        <div className="config-modal-overlay">
            <div className="config-modal">
                <div className="config-header">
                    <h2 className="config-title">Configure Assessment Link</h2>
                    <button className="close-btn" onClick={onClose}><X size={24} /></button>
                </div>

                <div className="config-body">
                    {/* Link Display Box */}
                    <div className="link-highlight-box">
                        <span className="link-label">Your Assessment URL</span>
                        <div className="exam-url-display">{examLink}</div>
                        <button className="copy-btn-large" onClick={copyToClipboard}>
                            <Copy size={20} />
                            <span>Copy Link</span>
                        </button>
                    </div>

                    <div className="settings-grid">
                        {/* Access Control */}
                        <div className="setting-card">
                            <div className="setting-header">
                                <Globe size={20} className="text-blue-500" />
                                <span className="setting-title">Access Control</span>
                            </div>

                            <div className="radio-group">
                                <label className="radio-label">
                                    <input
                                        type="radio"
                                        name="access_mode"
                                        checked={config.access_mode === 'public'}
                                        onChange={() => setConfig({ ...config, access_mode: 'public' })}
                                    />
                                    <div className="radio-text-group">
                                        <span className="radio-title">Public Link</span>
                                        <span className="radio-desc">Anyone with the link can take the exam</span>
                                    </div>
                                </label>

                                <label className="radio-label">
                                    <input
                                        type="radio"
                                        name="access_mode"
                                        checked={config.access_mode === 'private'}
                                        onChange={() => setConfig({ ...config, access_mode: 'private' })}
                                    />
                                    <div className="radio-text-group">
                                        <span className="radio-title">Private (Assigned Only)</span>
                                        <span className="radio-desc">Only assigned candidates can access</span>
                                    </div>
                                </label>

                                <label className="radio-label">
                                    <input
                                        type="radio"
                                        name="access_mode"
                                        checked={config.access_mode === 'password'}
                                        onChange={() => setConfig({ ...config, access_mode: 'password' })}
                                    />
                                    <div className="radio-text-group">
                                        <span className="radio-title">Password Protected</span>
                                        <span className="radio-desc">User must enter a password</span>
                                    </div>
                                </label>
                            </div>
                        </div>

                        {/* Availability Status */}
                        <div className="setting-card">
                            <div className="setting-header">
                                <Lock size={20} className={config.is_active ? "text-green-500" : "text-red-500"} />
                                <span className="setting-title">Availability</span>
                            </div>

                            <div className="radio-group">
                                <label className="form-group flex items-center gap-2">
                                    <span className="text-sm font-medium">Exam Status:</span>
                                    <button
                                        className={`px-3 py-1 rounded text-sm font-bold ${config.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}
                                        onClick={() => setConfig({ ...config, is_active: !config.is_active })}
                                    >
                                        {config.is_active ? 'ACTIVE' : 'INACTIVE'}
                                    </button>
                                </label>

                                {config.access_mode === 'password' && (
                                    <div className="mt-4">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Access Password</label>
                                        <input
                                            type="text"
                                            className="input-field"
                                            placeholder="Set a password"
                                            value={config.access_password}
                                            onChange={(e) => setConfig({ ...config, access_password: e.target.value })}
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="p-6 border-t border-gray-200 flex justify-end gap-3 bg-gray-50 rounded-b-xl">
                    <button className="btn-secondary" onClick={onClose}>Cancel</button>
                    <button className="btn-primary" onClick={handleSave}>Save Changes</button>
                </div>
            </div>
        </div>
    );
};

export default ExamLinkConfig;
