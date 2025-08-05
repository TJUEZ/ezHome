import express, { type Request, type Response } from 'express';
import fetch from 'node-fetch';

const router = express.Router();

// OneNet API代理路由
router.get('/query-device-property', async (req: Request, res: Response) => {
  try {
    const { product_id, device_name } = req.query;
    const authorization = req.headers.authorization;

    console.log('OneNet代理请求参数:', { product_id, device_name, auth: authorization?.substring(0, 50) + '...' });

    if (!product_id || !device_name || !authorization) {
      console.error('OneNet代理参数验证失败:', { product_id, device_name, hasAuth: !!authorization });
      return res.status(400).json({
        errno: 1,
        error: '缺少必要参数'
      });
    }

    const url = new URL('https://iot-api.heclouds.com/thingmodel/query-device-property');
    url.searchParams.append('product_id', product_id as string);
    url.searchParams.append('device_name', device_name as string);

    console.log('OneNet代理转发请求到:', url.toString());

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'authorization': authorization as string,
        'Content-Type': 'application/json'
      }
    });

    console.log('OneNet API响应状态:', response.status, response.statusText);

    const data = await response.json();
    console.log('OneNet API响应数据:', data);
    
    res.json(data);
  } catch (error) {
    console.error('OneNet代理错误:', error);
    res.status(500).json({
      errno: 1,
      error: '代理请求失败: ' + (error as Error).message
    });
  }
});

router.post('/set-device-property', async (req: Request, res: Response) => {
  try {
    const authorization = req.headers.authorization;
    const requestBody = req.body;

    console.log('OneNet设置属性代理请求参数:', {
      auth: authorization?.substring(0, 50) + '...',
      body: requestBody
    });

    if (!authorization || !requestBody) {
      console.error('OneNet设置属性参数验证失败:', { hasAuth: !!authorization, hasBody: !!requestBody });
      return res.status(400).json({
        errno: 1,
        error: '缺少必要参数'
      });
    }

    console.log('OneNet设置属性转发请求到: https://iot-api.heclouds.com/thingmodel/set-device-property');

    // 创建AbortController用于超时控制
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10秒超时

    try {
      const response = await fetch('https://iot-api.heclouds.com/thingmodel/set-device-property', {
        method: 'POST',
        headers: {
          'authorization': authorization as string,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      
      console.log('OneNet设置属性API响应状态:', response.status, response.statusText);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('OneNet设置属性API错误响应:', errorText);
        return res.status(response.status).json({
          errno: 1,
          error: `OneNet API错误: ${response.status} - ${errorText}`
        });
      }

      const data = await response.json();
      console.log('OneNet设置属性API响应数据:', data);
      
      res.json(data);
    } catch (fetchError: any) {
      clearTimeout(timeoutId);
      
      if (fetchError.name === 'AbortError') {
        console.error('OneNet设置属性请求超时');
        return res.status(408).json({
          errno: 1,
          error: '设备响应超时，请检查设备连接状态'
        });
      }
      
      throw fetchError;
    }
  } catch (error) {
    console.error('OneNet设置属性代理错误:', error);
    res.status(500).json({
      errno: 1,
      error: '代理请求失败: ' + (error as Error).message
    });
  }
});

export default router;