import { defineStore } from 'pinia';
import { ref } from 'vue';
import { login as apiLogin } from '@/api/auth';

export const useUserStore = defineStore('user', () => {
    const token = ref<string>(localStorage.getItem('zb_token') || '');
    const userInfo = ref<any>(JSON.parse(localStorage.getItem('zb_user_info') || '{}'));
    const isLoggedIn = ref<boolean>(!!localStorage.getItem('zb_token'));

    const login = async (username: string, password: string) => {
        try {
            const data = await apiLogin(username, password);
            // Adjust these field names based on actual API response
            if (data && data.data && data.data.token) {
                token.value = data.data.token;
                userInfo.value = data.data.user;
                isLoggedIn.value = true;

                localStorage.setItem('zb_token', token.value);
                localStorage.setItem('zb_user_info', JSON.stringify(userInfo.value));
                return true;
            } else {
                return false;
            }
        } catch (error) {
            throw error;
        }
    };

    const logout = () => {
        token.value = '';
        userInfo.value = {};
        isLoggedIn.value = false;
        localStorage.removeItem('zb_token');
        localStorage.removeItem('zb_user_info');
    };

    return {
        token,
        userInfo,
        isLoggedIn,
        login,
        logout
    };
});
