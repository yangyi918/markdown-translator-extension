import axios from 'axios';
import * as crypto from 'crypto';

export interface TranslationResult {
  success: boolean;
  translatedText: string;
  error?: string;
}

export type ApiType = 'mymemory' | 'google' | 'deepl' | 'baidu' | 'youdao';

export class Translator {
  private apiType: ApiType;
  private apiKey?: string;
  private apiSecret?: string; // 百度/腾讯翻译需要

  constructor(apiType: ApiType = 'mymemory', apiKey?: string, apiSecret?: string) {
    this.apiType = apiType;
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
  }

  /**
   * 翻译单个文本
   */
  async translateText(text: string): Promise<TranslationResult> {
    if (!text.trim()) {
      return { success: true, translatedText: text };
    }

    try {
      switch (this.apiType) {
        case 'mymemory':
          return await this.translateWithMyMemory(text);
        case 'baidu':
          return await this.translateWithBaidu(text);
        case 'youdao':
          return await this.translateWithYoudao(text);
        case 'deepl':
          return await this.translateWithDeepL(text);
        case 'google':
        default:
          return await this.translateWithGoogle(text);
      }
    } catch (error) {
      return {
        success: false,
        translatedText: text,
        error: error instanceof Error ? error.message : 'Unknown translation error'
      };
    }
  }

  /**
   * MyMemory 翻译 (推荐 - 免费无需API Key)
   * 官方网站: https://mymemory.translated.net/
   * 注意: 单次请求限制500字符
   */
  private async translateWithMyMemory(text: string): Promise<TranslationResult> {
    const MAX_LENGTH = 500;

    try {
      // 短文本直接翻译
      if (text.length <= MAX_LENGTH) {
        return await this.translateWithMyMemorySingle(text);
      }

      // 长文本按段落分段处理
      const paragraphs = text.split(/\n\n+/);
      const results: string[] = [];

      for (const para of paragraphs) {
        if (para.length <= MAX_LENGTH) {
          const result = await this.translateWithMyMemorySingle(para);
          results.push(result.translatedText);
        } else {
          // 极长段落按句子分段
          const sentences = para.split(/([.!?]+)/);
          let current = '';
          const paraResults: string[] = [];

          for (const s of sentences) {
            if ((current + s).length <= MAX_LENGTH) {
              current += s;
            } else {
              if (current.trim()) {
                const r = await this.translateWithMyMemorySingle(current);
                paraResults.push(r.translatedText);
              }
              current = s;
            }
          }
          if (current.trim()) {
            const r = await this.translateWithMyMemorySingle(current);
            paraResults.push(r.translatedText);
          }
          results.push(paraResults.join(''));
        }
      }

      return { success: true, translatedText: results.join('\n\n') };
    } catch (error) {
      if (axios.isAxiosError(error) && error.code === 'ECONNRESET') {
        throw new Error('网络连接被重置，请检查网络或稍后重试');
      }
      throw error;
    }
  }

  /**
   * 单次 MyMemory 翻译请求
   */
  private async translateWithMyMemorySingle(text: string): Promise<TranslationResult> {
    const url = 'https://api.mymemory.translated.net/get';

    const params = {
      q: text,
      langpair: 'en|zh-CN'
    };

    const response = await axios.get(url, { params, timeout: 30000 });

    if (response.data && response.data.responseStatus === 200) {
      return {
        success: true,
        translatedText: response.data.responseData.translatedText
      };
    }

    if (response.data && response.data.quotaFinished) {
      throw new Error('MyMemory 免费额度已用完，请稍后再试或使用其他翻译API');
    }

    throw new Error(response.data?.responseDetails || 'MyMemory translation failed');
  }

  /**
   * 百度翻译API (推荐 - 免费每月100万字符)
   * 申请地址: https://fanyi-api.baidu.com/
   */
  private async translateWithBaidu(text: string): Promise<TranslationResult> {
    if (!this.apiKey || !this.apiSecret) {
      throw new Error('百度翻译需要配置 API Key 和 Secret Key。请在VSCode设置中配置。');
    }

    const url = 'https://fanyi-api.baidu.com/api/trans/vip/translate';
    
    // 生成签名
    const salt = Date.now().toString();
    const sign = crypto
      .createHash('md5')
      .update(this.apiKey + text + salt + this.apiSecret)
      .digest('hex');

    const params = {
      q: text,
      from: 'en',
      to: 'zh',
      appid: this.apiKey,
      salt: salt,
      sign: sign
    };

    const response = await axios.post(url, null, { params });

    if (response.data && response.data.trans_result) {
      const translated = response.data.trans_result
        .map((item: { dst: string }) => item.dst)
        .join('');
      return { success: true, translatedText: translated };
    }

    if (response.data && response.data.error_code) {
      throw new Error(`百度翻译错误: ${response.data.error_msg || response.data.error_code}`);
    }

    throw new Error('Invalid Baidu translation response');
  }

  /**
   * 有道翻译API (免费有限额)
   * 申请地址: https://ai.youdao.com/
   */
  private async translateWithYoudao(text: string): Promise<TranslationResult> {
    if (!this.apiKey || !this.apiSecret) {
      throw new Error('有道翻译需要配置 API Key 和 Secret Key。请在VSCode设置中配置。');
    }

    const url = 'https://openapi.youdao.com/api';
    
    const salt = Date.now().toString();
    const curtime = Math.floor(Date.now() / 1000).toString();
    
    // 拼接签名原文
    const signStr = this.apiKey + text + salt + curtime + this.apiSecret;
    const sign = crypto.createHash('sha256').update(signStr).digest('hex');

    const params = {
      q: text,
      from: 'en',
      to: 'zh-CHS',
      appKey: this.apiKey,
      salt: salt,
      curtime: curtime,
      sign: sign,
      signType: 'v3'
    };

    const response = await axios.get(url, { params });

    if (response.data && response.data.translation) {
      return { success: true, translatedText: response.data.translation[0] };
    }

    if (response.data && response.data.errorCode) {
      throw new Error(`有道翻译错误: ${response.data.errorCode}`);
    }

    throw new Error('Invalid Youdao translation response');
  }

  /**
   * 使用 Google Translate API（免费版）
   * 注意: 国内可能无法访问
   */
  private async translateWithGoogle(text: string): Promise<TranslationResult> {
    const url = 'https://translate.googleapis.com/translate_a/single';

    const params = {
      client: 'gtx',
      sl: 'en',
      tl: 'zh-CN',
      dt: 't',
      q: text
    };

    try {
      const response = await axios.get(url, { params, timeout: 5000 });

      if (response.data && Array.isArray(response.data[0])) {
        let translated = '';
        for (const item of response.data[0]) {
          if (item[0]) {
            translated += item[0];
          }
        }
        return { success: true, translatedText: translated };
      }

      throw new Error('Invalid Google Translate response');
    } catch (error) {
      // Google 失败时，自动切换到 MyMemory
      console.warn('Google Translate failed, using MyMemory as fallback');
      return await this.translateWithMyMemory(text);
    }
  }

  /**
   * 使用 DeepL API（免费版有额度限制）
   */
  private async translateWithDeepL(text: string): Promise<TranslationResult> {
    if (!this.apiKey) {
      throw new Error('DeepL API key is required');
    }

    const url = 'https://api-free.deepl.com/v2/translate';

    const response = await axios.post(url, null, {
      params: {
        auth_key: this.apiKey,
        text: text,
        source_lang: 'EN',
        target_lang: 'ZH'
      }
    });

    if (response.data && response.data.translations && response.data.translations.length > 0) {
      return {
        success: true,
        translatedText: response.data.translations[0].text
      };
    }

    throw new Error('Invalid DeepL response');
  }

  /**
   * 设置 API 配置
   */
  setConfig(apiType: ApiType, apiKey?: string, apiSecret?: string): void {
    this.apiType = apiType;
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
  }
}