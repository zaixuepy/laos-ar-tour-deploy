const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const axios = require('axios');
const fs = require('fs');
const compression = require('compression');

const app = express();
const port = 3000;

// 启用Gzip压缩 - 压缩所有HTTP响应,可减少60-80%传输大小
app.use(compression({
  level: 6,           // 压缩级别(1-9),6是性能与压缩率的平衡点
  threshold: 1024,    // 大于1KB的响应才压缩
  filter: (req, res) => {
    // 已经是压缩格式的不再压缩
    if (req.headers['x-no-compression']) return false;
    return compression.filter(req, res);
  }
}));

// 硅基流动 API 配置（通过环境变量 SILICONFLOW_API_KEY 注入，勿硬编码密钥）
const SILICONFLOW_API_KEY = process.env.SILICONFLOW_API_KEY || '';
const SILICONFLOW_BASE_URL = 'https://api.siliconflow.cn/v1';

// 内置提示词：老挝风格，手绘/动漫风，无宗教元素
const IMAGE_PROMPT = `
Laos travel illustration, vibrant hand-drawn anime style, stunning visual impact.
Lush tropical karst mountains, turquoise blue lagoon water, bamboo rafts drifting on Nam Song River,
colorful traditional Lao textiles and silk patterns, local street food market with fresh tropical fruits,
hot air balloons floating over misty green valleys at sunrise, dense jungle canopy with exotic birds,
Mekong River golden sunset reflection, traditional wooden stilt houses along riverbanks,
local Lao children playing in rice paddies, elephant trekking through emerald forest,
watercolor and anime mixed style, vivid saturated colors, cinematic lighting,
highly detailed illustration, no religious symbols, no temples, no Buddha statues,
Southeast Asia nature and culture, breathtaking scenery, travel poster aesthetic.
`.trim();

const VIDEO_PROMPT = `
Laos nature travel cinematic video, smooth camera movement through lush karst landscape,
turquoise blue lagoon with crystal clear water, bamboo forest swaying in breeze,
hot air balloon rising over misty green mountains at golden hour,
Mekong River flowing through tropical jungle, colorful traditional Lao market scenes,
local people in traditional silk clothing, exotic tropical flowers blooming,
hand-drawn anime style color grading, vivid and vibrant tones, no religious elements,
no temples, no Buddha imagery, stunning Southeast Asia scenery, cinematic quality.
`.trim();

// Middleware
app.use(cors());
app.use(express.json());

// 静态文件服务 - 添加缓存头
const staticOptions = {
  maxAge: '1y',  // 静态资源缓存1年
  etag: true,
  lastModified: true,
  setHeaders: (res, filePath) => {
    // 字体文件强缓存
    if (filePath.endsWith('.ttf') || filePath.endsWith('.woff2')) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
    // 图片视频缓存
    if (/\.(jpg|jpeg|png|gif|mp4|webp)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=2592000'); // 30天
    }
  }
};

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
// 服务前端静态文件
app.use(express.static(path.join(__dirname, '..'), staticOptions));

// Multer setup
const storage = multer.diskStorage({
  destination: function (req, file, cb) { cb(null, 'uploads/') },
  filename: function (req, file, cb) { cb(null, Date.now() + path.extname(file.originalname)) }
});
const upload = multer({ storage: storage });

app.get('/', (req, res) => {
  res.send('Backend is running!');
});

// 图片生成：调用硅基流动文生图接口（FLUX不支持image参数，改为纯文生图）
app.post('/generate-image', upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });

  console.log('=== 图片生成请求开始 ===');
  console.log('上传文件:', req.file.filename, '大小:', req.file.size, 'bytes');

  try {
    const requestBody = {
      model: 'Kwai-Kolors/Kolors',
      prompt: IMAGE_PROMPT,
      n: 1,
      image_size: '1024x1024'
    };

    console.log('调用硅基流动API:', `${SILICONFLOW_BASE_URL}/images/generations`);
    console.log('使用模型:', requestBody.model);

    const response = await axios.post(
      `${SILICONFLOW_BASE_URL}/images/generations`,
      requestBody,
      {
        headers: {
          'Authorization': `Bearer ${SILICONFLOW_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 60000
      }
    );

    console.log('API响应状态:', response.status);
    console.log('API响应数据:', JSON.stringify(response.data, null, 2));

    const imageUrl = response.data.images[0].url;
    console.log('图片生成成功:', imageUrl);
    res.json({ imageUrl });

  } catch (error) {
    console.error('=== 图片生成失败 ===');
    console.error('错误状态码:', error.response?.status);
    console.error('错误详情:', JSON.stringify(error.response?.data, null, 2));
    console.error('错误信息:', error.message);
    res.status(500).json({ error: '图片生成失败', detail: error.response?.data || error.message });
  }
});

// 视频生成：调用硅基流动视频生成接口
app.post('/generate-video', upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });

  console.log('=== 视频生成请求开始 ===');
  console.log('上传文件:', req.file.filename, '大小:', req.file.size, 'bytes');

  try {
    const imageBuffer = fs.readFileSync(req.file.path);
    const base64Image = imageBuffer.toString('base64');
    const mimeType = req.file.mimetype || 'image/jpeg';

    const submitBody = {
      model: 'Wan-AI/Wan2.2-I2V-A14B',
      image: `data:${mimeType};base64,${base64Image}`,
      prompt: VIDEO_PROMPT
    };

    console.log('提交视频任务:', `${SILICONFLOW_BASE_URL}/video/submit`);
    console.log('使用模型:', submitBody.model);

    const submitRes = await axios.post(
      `${SILICONFLOW_BASE_URL}/video/submit`,
      submitBody,
      {
        headers: {
          'Authorization': `Bearer ${SILICONFLOW_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000
      }
    );

    console.log('提交响应状态:', submitRes.status);
    console.log('提交响应数据:', JSON.stringify(submitRes.data, null, 2));

    const requestId = submitRes.data.requestId;
    console.log('视频任务已提交, requestId:', requestId);

    // 轮询等待结果（最多等5分钟，每10秒查一次）
    let videoUrl = null;
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 10000));
      const statusRes = await axios.post(
        `${SILICONFLOW_BASE_URL}/video/status`,
        { requestId },
        {
          headers: {
            'Authorization': `Bearer ${SILICONFLOW_API_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );
      const status = statusRes.data.status;
      console.log(`视频状态 [${i+1}/30]:`, status);
      if (status === 'Succeed') {
        videoUrl = statusRes.data.results?.videos?.[0]?.url;
        break;
      } else if (status === 'Failed') {
        throw new Error('视频生成任务失败');
      }
    }

    if (!videoUrl) {
      // 超时但任务仍在进行，返回requestId让前端稍后查询
      return res.status(202).json({
        pending: true,
        requestId,
        message: '视频生成中，通常需要3-5分钟，请稍后点击「查询视频」按钮获取结果'
      });
    }

    res.json({ videoUrl });

  } catch (error) {
    console.error('=== 视频生成失败 ===');
    console.error('错误状态码:', error.response?.status);
    console.error('错误详情:', JSON.stringify(error.response?.data, null, 2));
    console.error('错误信息:', error.message);
    res.status(500).json({ error: '视频生成失败', detail: error.response?.data || error.message });
  }
});

// 视频状态查询接口
app.post('/query-video', async (req, res) => {
  const { requestId } = req.body;
  if (!requestId) return res.status(400).json({ error: '缺少 requestId' });

  try {
    const statusRes = await axios.post(
      `${SILICONFLOW_BASE_URL}/video/status`,
      { requestId },
      {
        headers: {
          'Authorization': `Bearer ${SILICONFLOW_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );
    const status = statusRes.data.status;
    console.log('查询视频状态:', status);

    if (status === 'Succeed') {
      const videoUrl = statusRes.data.results?.videos?.[0]?.url;
      return res.json({ status: 'Succeed', videoUrl });
    } else if (status === 'Failed') {
      return res.json({ status: 'Failed' });
    } else {
      return res.json({ status: 'InProgress' });
    }
  } catch (error) {
    console.error('查询视频状态失败:', error.response?.data || error.message);
    res.status(500).json({ error: '查询失败', detail: error.response?.data || error.message });
  }
});

// 确保 uploads 目录存在
const dir = './uploads';
if (!fs.existsSync(dir)){
    fs.mkdirSync(dir);
}

app.listen(port, () => {
  console.log(`Server listening at http://localhost:${port}`);
});
