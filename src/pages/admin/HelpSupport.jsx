import { useState } from 'react';
import { Mail, Phone, MapPin, Send, CheckCircle } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import './HelpSupport.css';

const HelpSupport = () => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        subject: '',
        message: ''
    });
    const [submitted, setSubmitted] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await api.post('/support/contact/', formData);
            setSubmitted(true);
            setFormData({ name: '', email: '', subject: '', message: '' });
            toast.success("Message sent! Check your email for confirmation.");
        } catch (error) {
            console.error('Support error:', error);
            toast.error(error.response?.data?.error || "Failed to send message. Please try again later.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="help-support-page">


            <div className="help-support-content">
                <div className="support-info-side">
                    <div className="contact-card-premium">
                        <div className="card-top">
                            <h2>Need more help?</h2>
                            <p>Our support team is available 24/7 to assist you with any technical issues or implementation questions.</p>
                        </div>

                        <div className="contact-methods-list">
                            <div className="method-item">
                                <div className="method-icon-box">
                                    <Mail size={22} />
                                </div>
                                <div className="method-details">
                                    <label>Email Us</label>
                                    <a href="mailto:support@mediamaticstudio.com" className="support-link">
                                        <p>support@mediamaticstudio.com</p>
                                    </a>
                                </div>
                            </div>

                            <div className="method-item">
                                <div className="method-icon-box">
                                    <Phone size={22} />
                                </div>
                                <div className="method-details">
                                    <label>Call Us</label>
                                    <a href="tel:+919629593615" className="support-link">
                                        <p>+91 96295 93615</p>
                                    </a>
                                    <a href="tel:+18882195755" className="support-link">
                                        <p className="secondary-text">US Toll Free: (+1) 888 219 5755</p>
                                    </a>
                                </div>
                            </div>

                            <div className="method-item">
                                <div className="method-icon-box">
                                    <MapPin size={22} />
                                </div>
                                <div className="method-details">
                                    <label>Visit Us</label>
                                    <a
                                        href="https://www.google.com/maps/search/?api=1&query=COVAI+TECH+PARK+Coimbatore+641014"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="support-link"
                                    >
                                        <p className="address-text">
                                            COVAI TECH PARK, Site No: 90,<br />
                                            Kovai Thiru Nagar, Kalapatty Village,<br />
                                            Coimbatore – 641 014
                                        </p>
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="contact-form-side">
                    <div className="form-card">
                        {submitted ? (
                            <div className="success-message">
                                <div className="success-icon-wrapper">
                                    <CheckCircle size={48} />
                                </div>
                                <h3>Message Sent Successfully!</h3>
                                <p>Thank you for reaching out. Our team will get back to you within 24 hours.</p>
                                <button className="btn-outline" onClick={() => setSubmitted(false)}>Send Another Message</button>
                            </div>
                        ) : (
                            <>
                                <h3>Contact Us</h3>
                                <p>Fill out the form below and we'll connect with you shortly.</p>
                                <form onSubmit={handleSubmit} className="support-ticket-form">
                                    <div className="form-row">
                                        <div className="form-group" style={{ flex: 1 }}>
                                            <label>Your Name</label>
                                            <input
                                                type="text"
                                                required
                                                placeholder="Enter your name"
                                                value={formData.name}
                                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            />
                                        </div>
                                        <div className="form-group" style={{ flex: 1 }}>
                                            <label>Email Address</label>
                                            <input
                                                type="email"
                                                required
                                                placeholder="name@company.com"
                                                value={formData.email}
                                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                    <div className="form-group">
                                        <label>Subject</label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="How can we help?"
                                            value={formData.subject}
                                            onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Message</label>
                                        <textarea
                                            required
                                            placeholder="Describe your issue or question in detail..."
                                            rows="5"
                                            value={formData.message}
                                            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                                        ></textarea>
                                    </div>
                                    <button type="submit" className="btn-submit-ticket" disabled={loading}>
                                        <Send size={18} />
                                        {loading ? 'Sending...' : 'Send Message'}
                                    </button>
                                </form>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default HelpSupport;
