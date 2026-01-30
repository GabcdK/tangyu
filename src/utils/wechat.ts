export const initWeChatShare = () => {
    // 在开发环境跳过请求，避免 "Unexpected token <" 错误
    if (import.meta.env.DEV) {
        console.log('开发环境：跳过微信分享配置请求');
        return;
    }

    // 使用 fetch 替代 jQuery.ajax
    fetch('/welfare/wxapi.php')
        .then(async response => {
            // 检查响应类型，确保是 JSON
            const contentType = response.headers.get("content-type");
            if (!contentType || !contentType.includes("application/json")) {
                throw new TypeError("Received non-JSON response from wxapi.php");
            }
            return response.json();
        })
        .then(data => {
            if (data.error) {
                console.error('微信配置错误:', data.error);
                return;
            }

            const wx = (window as any).wx;
            if (wx) {
                wx.config({
                    debug: false,
                    appId: data.appId,
                    timestamp: data.timestamp,
                    nonceStr: data.nonceStr,
                    signature: data.signature,
                    jsApiList: data.jsApiList || ['onMenuShareTimeline', 'onMenuShareAppMessage'],
                    openTagList: ['wx-open-launch-weapp'] // 添加小程序跳转标签权限
                });

                wx.ready(() => {
                    const shareData = {
                        title: 'AI 智能简历 & 心理智能导测',
                        desc: 'AI 帮你生成专业简历，智能导测助你了解自我。提供一键简历润色与全方位心理健康评估。',
                        link: window.location.href.split('#')[0],
                        imgUrl: 'https://www.songyinuo.com/student/share.png',
                    };

                    // 分享到朋友圈
                    wx.onMenuShareTimeline({
                        ...shareData,
                        success: () => console.log('分享到朋友圈成功')
                    });

                    // 分享给朋友
                    wx.onMenuShareAppMessage({
                        ...shareData,
                        success: () => console.log('分享给朋友成功')
                    });
                });
            }
        })
        .catch(error => {
            console.error('获取微信配置失败:', error);
        });
}
