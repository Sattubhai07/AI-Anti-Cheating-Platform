import React, {
    createContext,
    useState,
    useContext,
    useEffect,
    useCallback
} from 'react';

const AuthContext = createContext(null);


// ══════════════════════════════════════════
// JWT EXPIRATION CHECK
// ══════════════════════════════════════════

const getTokenExpiry = (token) => {
    try {
        const payload = JSON.parse(
            atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))
        );

        return payload.exp ? payload.exp * 1000 : null;
    } catch {
        return null;
    }
};


export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(() => {
        try {
            const stored = localStorage.getItem('user');
            return stored ? JSON.parse(stored) : null;
        } catch {
            return null;
        }
    });

    const [token, setToken] = useState(
        () => localStorage.getItem('token') || null
    );


    // ══════════════════════════════════════════
    // LOGOUT
    // ══════════════════════════════════════════

    const logout = useCallback(() => {

        setUser(null);
        setToken(null);

        localStorage.removeItem('user');
        localStorage.removeItem('token');

    }, []);


    // ══════════════════════════════════════════
    // AUTOMATIC TOKEN EXPIRATION
    // ══════════════════════════════════════════

    useEffect(() => {

        if (!token) return;

        const expiryTime = getTokenExpiry(token);

        if (!expiryTime) {
            logout();
            return;
        }

        const remainingTime = expiryTime - Date.now();

        // Token already expired
        if (remainingTime <= 0) {
            logout();
            window.location.href = '/login?session=expired';
            return;
        }

        // Automatically logout exactly when token expires
        const timer = setTimeout(() => {

            logout();

            window.location.href = '/login?session=expired';

        }, remainingTime);

        return () => clearTimeout(timer);

    }, [token, logout]);


    // ══════════════════════════════════════════
    // LOGIN
    // ══════════════════════════════════════════

    const login = (userData, userToken) => {

        setUser(userData);
        setToken(userToken);

        localStorage.setItem(
            'user',
            JSON.stringify(userData)
        );

        localStorage.setItem(
            'token',
            userToken
        );
    };


    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                login,
                logout
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};


export const useAuth = () => useContext(AuthContext);