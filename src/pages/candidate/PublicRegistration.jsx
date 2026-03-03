import { useState, useEffect } from 'react';
import { User, Mail, Phone, Users, CheckCircle, ArrowRight } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../../services/api';
import './PublicRegistration.css';
import logo from '../../assets/logo.png';

const PublicRegistration = () => {
    const [formData, setFormData] = useState({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        section: '',
    });
    const [sections, setSections] = useState([]);
    const [loading, setLoading] = useState(false);
    const [registeredCandidate, setRegisteredCandidate] = useState(null);

    useEffect(() => {
        fetchSections();
    }, []);

    const fetchSections = async () => {
        try {
            const response = await api.get('/questions/sections/');
            setSections(response.data.results || response.data);
        } catch (error) {
            console.error("Failed to load sections");
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (formData.phone && !/^\d{10}$/.test(formData.phone)) {
            toast.error("Phone number must be exactly 10 digits");
            return;
        }

        try {
            setLoading(true);
            const response = await api.post('/auth/candidates/public-register/', {
                ...formData,
                section: formData.section || null
            });
            setRegisteredCandidate(response.data);
            toast.success("Registration successful!");
        } catch (error) {
            const errorData = error.response?.data || {};
            let errorMsg = "Registration failed";
            if (typeof errorData === 'object') {
                errorMsg = Object.values(errorData).flat().join(', ') || errorMsg;
            }
            toast.error(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    if (registeredCandidate) {
        return (
            <div className="public-reg-wrapper">
                <div className="reg-card">
                    <div className="success-area">
                        <div className="success-icon">
                            <CheckCircle size={40} />
                        </div>
                        <h2>Registration Successful!</h2>
                        <p style={{ fontSize: '1.2rem', marginBottom: '10px' }}>
                            Welcome, <strong>{registeredCandidate.full_name}</strong>!
                        </p>
                        <p style={{ color: '#64748b' }}>Your profile has been created successfully.</p>

                        <p style={{ fontSize: '0.9rem', color: '#64748b', marginTop: '30px' }}>
                            You can now close this window or wait for exam instructions.
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="public-reg-wrapper">
            <div className="reg-card">
                <div className="reg-header">
                    <img src={logo} alt="Logo" className="reg-logo" />
                    <h2>Candidate Registration</h2>
                    <p>Enter your details to register for the assessment portal</p>
                </div>

                <form className="reg-form" onSubmit={handleSubmit}>
                    <div className="name-row">
                        <div className="input-group">
                            <label className="input-label required-label">First Name</label>
                            <div className="input-wrapper">
                                <User className="input-icon" size={18} />
                                <input
                                    type="text"
                                    className="reg-input"
                                    placeholder="First Name"
                                    required
                                    value={formData.first_name}
                                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="input-group">
                            <label className="input-label required-label">Last Name</label>
                            <div className="input-wrapper">
                                <User className="input-icon" size={18} />
                                <input
                                    type="text"
                                    className="reg-input"
                                    placeholder="Last Name"
                                    required
                                    value={formData.last_name}
                                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="input-group">
                        <label className="input-label required-label">Email Address</label>
                        <div className="input-wrapper">
                            <Mail className="input-icon" size={18} />
                            <input
                                type="email"
                                className="reg-input"
                                placeholder="name@example.com"
                                required
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="input-group">
                        <label className="input-label">Phone Number (Optional)</label>
                        <div className="input-wrapper">
                            <Phone className="input-icon" size={18} />
                            <input
                                type="text"
                                className="reg-input"
                                placeholder="10-digit mobile number"
                                maxLength="10"
                                value={formData.phone}
                                onChange={(e) => {
                                    const val = e.target.value.replace(/\D/g, '');
                                    setFormData({ ...formData, phone: val });
                                }}
                            />
                        </div>
                    </div>

                    <div className="input-group">
                        <label className="input-label required-label">Section</label>
                        <div className="input-wrapper">
                            <Users className="input-icon" size={18} />
                            <select
                                className="reg-input reg-select"
                                required
                                value={formData.section}
                                onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                            >
                                <option value="">Select your section</option>
                                {sections.map(sec => (
                                    <option key={sec.id} value={sec.id}>{sec.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <button className="btn-submit-reg" type="submit" disabled={loading}>
                        {loading ? 'Registering...' : 'Complete Registration'}
                        {!loading && <ArrowRight size={18} />}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default PublicRegistration;
