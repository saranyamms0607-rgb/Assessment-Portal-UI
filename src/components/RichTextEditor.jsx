import { useRef, useEffect, useState } from 'react';
import {
    Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight,
    List, ListOrdered, Image as ImageIcon, Table, Omega
} from 'lucide-react';
import SpecialCharPicker from './SpecialCharPicker';
import './RichTextEditor.css';

const RichTextEditor = ({
    value,
    onChange,
    placeholder = "Enter text...",
    toolbar = 'full',
    className = ''
}) => {
    const editorRef = useRef(null);
    const fileInputRef = useRef(null);
    const [showSpecialChars, setShowSpecialChars] = useState(false);

    useEffect(() => {
        if (editorRef.current && value !== editorRef.current.innerHTML) {
            editorRef.current.innerHTML = value || '';
        }
    }, [value]);

    const execCommand = (command, value = null) => {
        document.execCommand(command, false, value);
        editorRef.current?.focus();
        updateContent();
    };

    const updateContent = () => {
        if (editorRef.current) {
            onChange(editorRef.current.innerHTML);
        }
    };

    const handleImageUpload = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            // Check if file is an image
            if (!file.type.startsWith('image/')) {
                alert('Please select an image file');
                return;
            }

            // Check file size (max 5MB)
            if (file.size > 5 * 1024 * 1024) {
                alert('Image size should be less than 5MB');
                return;
            }

            const reader = new FileReader();
            reader.onload = (event) => {
                const base64Image = event.target.result;
                execCommand('insertImage', base64Image);
            };
            reader.readAsDataURL(file);
        }
        // Reset input
        e.target.value = '';
    };

    const insertImage = () => {
        fileInputRef.current?.click();
    };

    const insertSpecialChar = (char) => {
        execCommand('insertText', char);
    };

    const insertTable = () => {
        const rows = prompt('Number of rows:', '2');
        const cols = prompt('Number of columns:', '2');
        if (rows && cols) {
            let tableHTML = '<table border="1" style="border-collapse: collapse; width: 100%;">';
            for (let i = 0; i < parseInt(rows); i++) {
                tableHTML += '<tr>';
                for (let j = 0; j < parseInt(cols); j++) {
                    tableHTML += '<td style="padding: 8px; border: 1px solid #ddd;">&nbsp;</td>';
                }
                tableHTML += '</tr>';
            }
            tableHTML += '</table>';
            execCommand('insertHTML', tableHTML);
        }
    };

    const FullToolbar = () => (
        <div className="rte-toolbar">
            <button type="button" onClick={() => execCommand('bold')} title="Bold">
                <Bold size={16} />
            </button>
            <button type="button" onClick={() => execCommand('italic')} title="Italic">
                <Italic size={16} />
            </button>
            <button type="button" onClick={() => execCommand('underline')} title="Underline">
                <Underline size={16} />
            </button>
            <div className="toolbar-divider"></div>
            <button type="button" onClick={() => execCommand('justifyLeft')} title="Align Left">
                <AlignLeft size={16} />
            </button>
            <button type="button" onClick={() => execCommand('justifyCenter')} title="Align Center">
                <AlignCenter size={16} />
            </button>
            <button type="button" onClick={() => execCommand('justifyRight')} title="Align Right">
                <AlignRight size={16} />
            </button>
            <div className="toolbar-divider"></div>
            <button type="button" onClick={() => execCommand('insertUnorderedList')} title="Bullet List">
                <List size={16} />
            </button>
            <button type="button" onClick={() => execCommand('insertOrderedList')} title="Numbered List">
                <ListOrdered size={16} />
            </button>
            <div className="toolbar-divider"></div>
            <button type="button" onClick={insertImage} title="Insert Image">
                <ImageIcon size={16} />
            </button>
            <button type="button" onClick={insertTable} title="Insert Table">
                <Table size={16} />
            </button>
            <div className="toolbar-divider"></div>
            <button type="button" onClick={() => setShowSpecialChars(true)} title="Special Characters">
                <Omega size={16} />
            </button>
            <button type="button" onClick={() => execCommand('subscript')} title="Subscript">
                x<sub>2</sub>
            </button>
            <button type="button" onClick={() => execCommand('superscript')} title="Superscript">
                x<sup>2</sup>
            </button>
        </div>
    );

    const SimpleToolbar = () => (
        <div className="rte-toolbar rte-toolbar-simple">
            <button type="button" onClick={() => setShowSpecialChars(true)} title="Special Characters">
                <Omega size={14} />
            </button>
            <button type="button" onClick={() => execCommand('subscript')} title="Subscript">
                x<sub>2</sub>
            </button>
            <button type="button" onClick={() => execCommand('superscript')} title="Superscript">
                x<sup>2</sup>
            </button>
            <button type="button" onClick={insertImage} title="Insert Image">
                <ImageIcon size={14} />
            </button>
        </div>
    );

    return (
        <div className={`rich-text-editor ${className}`}>
            {toolbar === 'full' ? <FullToolbar /> : <SimpleToolbar />}
            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                style={{ display: 'none' }}
            />
            <div
                ref={editorRef}
                contentEditable
                className="rte-content"
                onInput={updateContent}
                onBlur={updateContent}
                data-placeholder={placeholder}
                suppressContentEditableWarning
            />
            {showSpecialChars && (
                <SpecialCharPicker
                    onSelect={insertSpecialChar}
                    onClose={() => setShowSpecialChars(false)}
                />
            )}
        </div>
    );
};

export default RichTextEditor;
