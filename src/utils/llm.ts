import type { DialogueHistory } from "../types/aiDialogue";
import { WorkerPool } from "../worker/workerPool";

// Default configuration
const API_URL =
    "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions";
const MODEL = "qwen-turbo";

// Initialize worker pool
const workerPool = new WorkerPool(2);

export async function analyzeIntent(
    userInput: string,
    // biome-ignore lint/suspicious/noExplicitAny: Generic list data
    listData: any[],
    apiKey: string,
    onProgress: (text: string) => void,
): Promise<string | null> {
    // Simplify list data for prompt
    const simplifiedList = listData.map((item) => ({
        name: item.name,
        path: item.path,
        desc: item.introduction
            // biome-ignore lint/suspicious/noExplicitAny: Complex nested structure
            .map((i: any) => (Array.isArray(i) ? i.join("") : i))
            .join("")
            .substring(0, 100), // Truncate description
    }));

    const systemPrompt = `
你是一个乐于助人的助手，帮助用户找到合适的心理测试。
这是可用测试的列表：
${JSON.stringify(simplifiedList, null, 2)}

用户将描述他们想要测试的内容。你必须分析他们的请求，并从列表中选择最合适的测试。
仅返回所选测试的 "path"。
不要返回任何其他文本或解释。
`;

    const messages: DialogueHistory = [
        { role: "system", content: systemPrompt },
        { role: "user", content: userInput },
    ];

    return new Promise((resolve) => {
        let finalResponse = "";
        workerPool.execute(messages, apiKey, MODEL, API_URL, (text, isComplete) => {
            finalResponse = text;
            onProgress(text);
            if (isComplete) {
                // Clean up response to get just the path
                const path = finalResponse.trim().replace(/['"`]/g, "");
                resolve(path === "null" ? null : path);
            }
        });
    });
}

export async function generateSummary(
    userIntent: string,
    // biome-ignore lint/suspicious/noExplicitAny: Result data varies
    testResult: any,
    apiKey: string,
    onProgress: (text: string) => void,
): Promise<string> {
    const systemPrompt = `
你是一个专业的心理咨询助手。
用户之前的问题是："${userIntent}"
用户刚刚完成了一个心理测试，结果如下：
${JSON.stringify(testResult, null, 2)}

请根据用户的初始问题和测试结果，为用户提供一份约 300 字的总结和建议。
语气要温柔、专业、具有同理心。
`;

    const messages: DialogueHistory = [
        { role: "system", content: systemPrompt },
        { role: "user", content: "请帮我分析一下结果。" },
    ];

    return new Promise((resolve) => {
        let finalResponse = "";
        workerPool.execute(messages, apiKey, MODEL, API_URL, (text, isComplete) => {
            finalResponse = text;
            onProgress(text);
            if (isComplete) {
                resolve(finalResponse);
            }
        });
    });
}

export async function generateResume(
    userDescription: string,
    // biome-ignore lint/suspicious/noExplicitAny: Template structure varies
    template: any,
    apiKey: string,
    onProgress: (text: string) => void,
    // biome-ignore lint/suspicious/noExplicitAny: Returns resume object
): Promise<any> {
    const systemPrompt = `
你是一个专业的简历生成专家。
用户会提供一段关于他们经历的描述。
你需要根据这段描述，填写并生成一份完整的 JSON 格式简历。
请严格按照以下 JSON 模板的结构返回数据，不要修改键名，只填充值。
模板中没有提到的信息，请根据用户的描述进行合理的推断和润色，使其看起来专业。
如果用户没有提供某些部分的信息（如教育经历），可以留空或生成合理的占位符。

JSON 模板结构：
${JSON.stringify(template, null, 2)}

请直接返回 JSON 字符串，不要包含 markdown 格式（如 \`\`\`json ... \`\`\`），不要包含任何解释性文字。
`;

    const messages: DialogueHistory = [
        { role: "system", content: systemPrompt },
        { role: "user", content: userDescription },
    ];

    return new Promise((resolve, reject) => {
        let finalResponse = "";
        workerPool.execute(messages, apiKey, MODEL, API_URL, (text, isComplete) => {
            finalResponse = text;
            onProgress(text);
            if (isComplete) {
                try {
                    // --- 【核心修复】强力清洗逻辑 ---
                    let jsonStr = finalResponse.trim();

                    // 1. 移除 Markdown 标记
                    jsonStr = jsonStr.replace(/```json/g, '').replace(/```/g, '').trim();

                    // 2. 【新增】暴力截取：找到第一个 '{' 和最后一个 '}'
                    // 这能防止 AI 在 JSON 前后说废话（如“好的，这是你的简历...”）
                    const firstBracket = jsonStr.indexOf('{');
                    const lastBracket = jsonStr.lastIndexOf('}');

                    if (firstBracket === -1 || lastBracket === -1) {
                        throw new Error("未找到 JSON 结构");
                    }

                    // 截取中间部分
                    jsonStr = jsonStr.substring(firstBracket, lastBracket + 1);
                    // --------------------------------

                    const resumeData = JSON.parse(jsonStr);
                    resolve(resumeData);
                } catch (e) {
                    console.error("AI 返回的原始内容:", finalResponse); // 方便你调试
                    reject(new Error("生成失败：AI 返回的数据无法解析，请重试"));
                }
            }
        });
    });
}