import { ChatGoogleGenerativeAI } from '@langchain/google-genai';

/**
 * 创建 Google Gemini 模型实例
 * @param modelId 模型 ID（可选），直接使用前端传入的模型名称
 * @returns ChatGoogleGenerativeAI 实例
 */
export function createModel(modelId?: string): ChatGoogleGenerativeAI {
  // 直接使用前端传入的模型名称，无需映射
  // 如果未指定，使用环境变量或默认值
  const modelName = modelId || process.env.GOOGLE_MODEL_NAME || 'gemini-2.5-flash';

  console.log('创建模型实例:', modelName);

  return new ChatGoogleGenerativeAI({
    model: modelName,
    apiKey: process.env.GOOGLE_API_KEY,
    temperature: 0.7,
    streaming: true, // 启用流式响应
  });
}
