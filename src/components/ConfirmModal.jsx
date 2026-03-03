
import React from 'react';
import { HelpCircle, AlertTriangle, Info, X } from 'lucide-react';
import './ConfirmModal.css';

const ConfirmModal = ({
    isOpen,
    onClose,
    onConfirm,
    title = 'Confirm Action',
    message = 'Are you sure you want to proceed?',
    type = 'danger', // 'danger', 'warning', 'info'
    confirmText = 'Proceed',
    cancelText = 'Cancel'
}) => {
    if (!isOpen) return null;

    const getIcon = () => {
        switch (type) {
            case 'danger': return <AlertTriangle size={32} className="modal-icon-danger" />;
            case 'warning': return <HelpCircle size={32} className="modal-icon-warning" />;
            case 'info': return <Info size={32} className="modal-icon-info" />;
            default: return <HelpCircle size={32} className="modal-icon-info" />;
        }
    };

    const getConfirmBtnClass = () => {
        switch (type) {
            case 'danger': return 'btn-confirm-danger';
            case 'warning': return 'btn-confirm-warning';
            default: return 'btn-confirm-primary';
        }
    };

    return (
        <div className="custom-modal-overlay">
            <div className="custom-modal-box">
                <button className="custom-modal-close" onClick={onClose}><X size={18} /></button>

                <div className="custom-modal-header">
                    <div className="custom-modal-icon-wrapper">
                        {getIcon()}
                    </div>
                    <h3 className="custom-modal-title">{title}</h3>
                </div>

                <div className="custom-modal-body">
                    <p className="custom-modal-message">{message}</p>
                </div>

                <div className="custom-modal-footer">
                    <button className="custom-modal-btn custom-modal-btn-secondary" onClick={onClose}>
                        {cancelText}
                    </button>
                    <button className={`custom-modal-btn ${getConfirmBtnClass()}`} onClick={() => {
                        onConfirm();
                        onClose();
                    }}>
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ConfirmModal;
