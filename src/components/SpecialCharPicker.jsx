import { useState } from 'react';
import { X } from 'lucide-react';
import './SpecialCharPicker.css';

const SpecialCharPicker = ({ onSelect, onClose }) => {
    const specialChars = [
        // Common symbols
        '"', "'", '¢', '€', '£', '¥', '©', '®', '™', '‰', 'µ', '•', '·', '…',
        // Math symbols
        '±', '×', '÷', '≠', '≈', '≤', '≥', '∞', '∑', '∏', '√', '∫', '∂', '∆',
        // Greek letters (lowercase)
        'α', 'β', 'γ', 'δ', 'ε', 'ζ', 'η', 'θ', 'ι', 'κ', 'λ', 'μ', 'ν', 'ξ', 'ο', 'π', 'ρ', 'σ', 'τ', 'υ', 'φ', 'χ', 'ψ', 'ω',
        // Greek letters (uppercase)
        'Α', 'Β', 'Γ', 'Δ', 'Ε', 'Ζ', 'Η', 'Θ', 'Ι', 'Κ', 'Λ', 'Μ', 'Ν', 'Ξ', 'Ο', 'Π', 'Ρ', 'Σ', 'Τ', 'Υ', 'Φ', 'Χ', 'Ψ', 'Ω',
        // Arrows
        '←', '→', '↑', '↓', '↔', '⇐', '⇒', '⇑', '⇓', '⇔',
        // Subscripts
        '₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉',
        // Superscripts
        '⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹',
        // Other
        '§', '¶', '†', '‡', '‹', '›', '«', '»', '°', '′', '″', '∀', '∃', '∅', '∈', '∉', '∋', '∧', '∨', '∩', '∪', '⊂', '⊃', '⊆', '⊇'
    ];

    return (
        <div className="special-char-overlay" onClick={onClose}>
            <div className="special-char-modal" onClick={(e) => e.stopPropagation()}>
                <div className="special-char-header">
                    <h3>Special character</h3>
                    <button onClick={onClose} className="close-btn">
                        <X size={18} />
                    </button>
                </div>
                <div className="special-char-grid">
                    {specialChars.map((char, index) => (
                        <button
                            key={index}
                            className="char-button"
                            onClick={() => {
                                onSelect(char);
                                onClose();
                            }}
                            title={char}
                        >
                            {char}
                        </button>
                    ))}
                </div>
                <div className="special-char-footer">
                    <button className="btn-secondary" onClick={onClose}>Close</button>
                </div>
            </div>
        </div>
    );
};

export default SpecialCharPicker;
