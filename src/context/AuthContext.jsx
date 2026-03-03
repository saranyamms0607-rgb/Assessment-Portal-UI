import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { jwtDecode } from 'jwt-decode';
import { toast } from 'react-toastify';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        const token = localStorage.getItem('accessToken');

        if (token && storedUser) {
            try {
                const decoded = jwtDecode(token);
                // Check expiry
                if (decoded.exp * 1000 < Date.now()) {
                    logout(false);
                } else {
                    setUser(JSON.parse(storedUser));
                }
            } catch (e) {
                logout(false);
            }
        }
        setLoading(false);
    }, []);

    const login = async (username, password) => {
        try {
            const response = await api.post('/auth/login/', { username, password });

            console.log('✅ Login API Response Status:', response.status);
            console.log('📦 Full Response Object:', response);
            console.log('📦 Response Data:', response.data);
            console.log('🔑 Access Token:', response.data?.access);
            console.log('🔄 Refresh Token:', response.data?.refresh);
            console.log('👤 User Data:', response.data?.user);

            // Check if response.data exists first
            if (!response || !response.data) {
                console.error('Invalid response from server:', response);
                throw new Error('Server returned an invalid response');
            }

            const { access, refresh, user } = response.data;

            if (!access || !refresh) {
                console.error('Backend Response Data:', response.data);
                throw new Error(`Invalid response from server: Missing tokens. Received: ${JSON.stringify(response.data)}`);
            }

            localStorage.setItem('accessToken', access);
            localStorage.setItem('refreshToken', refresh);
            localStorage.setItem('user', JSON.stringify(user));

            setUser(user);
            toast.success("Login successful! Welcome back.");
            return { success: true };
        } catch (error) {
            console.error('Login error', error);
            console.error('Full error object:', error.response || error);

            // Better error message extraction
            let msg = 'Login failed';
            if (error.response?.data?.error) {
                msg = error.response.data.error;
            } else if (error.response?.data?.detail) {
                msg = error.response.data.detail;
            } else if (error.message) {
                msg = error.message;
            }

            toast.error(msg);
            return { success: false, error: msg };
        }
    };

    const logout = async (showMessage = true) => {
        try {
            const refresh = localStorage.getItem('refreshToken');
            if (refresh) {
                await api.post('/auth/logout/', { refresh_token: refresh });
            }
            if (showMessage) {
                toast.success("Logged out successfully");
            }
        } catch (e) {
            console.error(e);
        } finally {
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            localStorage.removeItem('user');
            setUser(null);
        }
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, loading, isAdmin: user?.user_type === 'admin' || user?.is_superuser }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
