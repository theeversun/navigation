const express = require('express');
const yaml = require('js-yaml');
const fs = require('fs').promises;
const fsSync = require('fs');
const path = require('path');
const axios = require('axios');
const crypto = require('crypto');
const multer = require('multer');

const app = express();
const PORT = 3000;

// 配置文件路径
const CONFIG_PATH = process.env.CONFIG_PATH || '/etc/webstack/config/navigation.yaml';
const ICONS_DIR = process.env.ICONS_DIR || '/usr/share/nginx/html/icons';

// 确保icons目录存在
if (!fsSync.existsSync(ICONS_DIR)) {
    fsSync.mkdirSync(ICONS_DIR, { recursive: true });
}

// 中间件
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS中间件
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

// 读取配置文件
async function readConfig() {
    try {
        const content = await fs.readFile(CONFIG_PATH, 'utf8');
        return yaml.load(content);
    } catch (error) {
        console.error('读取配置文件失败:', error);
        return { categories: [] };
    }
}

// 写入配置文件
async function writeConfig(config) {
    try {
        const yamlStr = yaml.dump(config, {
            indent: 2,
            lineWidth: -1,
            noRefs: true
        });
        await fs.writeFile(CONFIG_PATH, yamlStr, 'utf8');
        return true;
    } catch (error) {
        console.error('写入配置文件失败:', error);
        return false;
    }
}

// 下载图标到本地
async function downloadIcon(iconUrl) {
    try {
        // 验证URL
        new URL(iconUrl);

        // 下载图标
        const response = await axios.get(iconUrl, {
            responseType: 'arraybuffer',
            timeout: 10000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        });

        // 获取文件扩展名
        let ext = path.extname(new URL(iconUrl).pathname);
        if (!ext) {
            // 根据Content-Type确定扩展名
            const contentType = response.headers['content-type'];
            if (contentType) {
                if (contentType.includes('svg')) ext = '.svg';
                else if (contentType.includes('png')) ext = '.png';
                else if (contentType.includes('jpeg') || contentType.includes('jpg')) ext = '.jpg';
                else if (contentType.includes('ico')) ext = '.ico';
                else ext = '.png';
            } else {
                ext = '.png';
            }
        }

        // 生成唯一文件名
        const hash = crypto.createHash('md5').update(iconUrl).digest('hex').substring(0, 8);
        const timestamp = Date.now();
        const filename = `icon_${timestamp}_${hash}${ext}`;
        const filepath = path.join(ICONS_DIR, filename);

        // 保存文件
        await fs.writeFile(filepath, response.data);

        // 返回相对路径
        return `/icons/${filename}`;
    } catch (error) {
        console.error('下载图标失败:', error.message);
        throw new Error(`下载图标失败: ${error.message}`);
    }
}

// API路由

// 获取所有分类
app.get('/api/categories', async (req, res) => {
    try {
        const config = await readConfig();
        res.json(config.categories || []);
    } catch (error) {
        res.status(500).json({ error: '获取分类失败' });
    }
});

// 获取完整配置
app.get('/api/config', async (req, res) => {
    try {
        const config = await readConfig();
        res.json(config);
    } catch (error) {
        res.status(500).json({ error: '获取配置失败' });
    }
});

// 添加分类
app.post('/api/categories', async (req, res) => {
    try {
        const { name } = req.body;
        if (!name) {
            return res.status(400).json({ error: '分类名称不能为空' });
        }

        const config = await readConfig();
        if (!config.categories) {
            config.categories = [];
        }

        // 检查是否已存在同名分类
        if (config.categories.some(cat => cat.name === name)) {
            return res.status(400).json({ error: '分类名称已存在' });
        }

        config.categories.push({
            name,
            sites: []
        });

        await writeConfig(config);
        res.json({ success: true, category: { name, sites: [] } });
    } catch (error) {
        console.error('添加分类失败:', error);
        res.status(500).json({ error: '添加分类失败' });
    }
});

// 删除分类
app.delete('/api/categories/:categoryName', async (req, res) => {
    try {
        const { categoryName } = req.params;
        const config = await readConfig();

        if (!config.categories) {
            return res.status(404).json({ error: '分类不存在' });
        }

        const index = config.categories.findIndex(cat => cat.name === categoryName);
        if (index === -1) {
            return res.status(404).json({ error: '分类不存在' });
        }

        config.categories.splice(index, 1);
        await writeConfig(config);
        res.json({ success: true });
    } catch (error) {
        console.error('删除分类失败:', error);
        res.status(500).json({ error: '删除分类失败' });
    }
});

// 添加导航项
app.post('/api/categories/:categoryName/sites', async (req, res) => {
    try {
        const { categoryName } = req.params;
        const { name, url, icon, iconUrl } = req.body;

        if (!name || !url) {
            return res.status(400).json({ error: '名称和URL不能为空' });
        }

        const config = await readConfig();
        if (!config.categories) {
            return res.status(404).json({ error: '分类不存在' });
        }

        const category = config.categories.find(cat => cat.name === categoryName);
        if (!category) {
            return res.status(404).json({ error: '分类不存在' });
        }

        let finalIcon = icon || '';

        // 如果提供了iconUrl，下载图标
        if (iconUrl && iconUrl.trim()) {
            try {
                finalIcon = await downloadIcon(iconUrl.trim());
            } catch (error) {
                return res.status(400).json({ error: error.message });
            }
        }

        const newSite = {
            name,
            url,
            icon: finalIcon
        };

        if (!category.sites) {
            category.sites = [];
        }

        category.sites.push(newSite);
        await writeConfig(config);

        res.json({ success: true, site: newSite });
    } catch (error) {
        console.error('添加导航项失败:', error);
        res.status(500).json({ error: '添加导航项失败' });
    }
});

// 更新导航项
app.put('/api/categories/:categoryName/sites/:siteIndex', async (req, res) => {
    try {
        const { categoryName, siteIndex } = req.params;
        const { name, url, icon, iconUrl } = req.body;
        const index = parseInt(siteIndex);

        if (!name || !url) {
            return res.status(400).json({ error: '名称和URL不能为空' });
        }

        const config = await readConfig();
        const category = config.categories?.find(cat => cat.name === categoryName);

        if (!category || !category.sites || !category.sites[index]) {
            return res.status(404).json({ error: '导航项不存在' });
        }

        let finalIcon = icon || category.sites[index].icon || '';

        // 如果提供了新的iconUrl，下载图标
        if (iconUrl && iconUrl.trim()) {
            try {
                finalIcon = await downloadIcon(iconUrl.trim());
            } catch (error) {
                return res.status(400).json({ error: error.message });
            }
        }

        category.sites[index] = {
            name,
            url,
            icon: finalIcon
        };

        await writeConfig(config);
        res.json({ success: true, site: category.sites[index] });
    } catch (error) {
        console.error('更新导航项失败:', error);
        res.status(500).json({ error: '更新导航项失败' });
    }
});

// 删除导航项
app.delete('/api/categories/:categoryName/sites/:siteIndex', async (req, res) => {
    try {
        const { categoryName, siteIndex } = req.params;
        const index = parseInt(siteIndex);

        const config = await readConfig();
        const category = config.categories?.find(cat => cat.name === categoryName);

        if (!category || !category.sites || !category.sites[index]) {
            return res.status(404).json({ error: '导航项不存在' });
        }

        category.sites.splice(index, 1);
        await writeConfig(config);
        res.json({ success: true });
    } catch (error) {
        console.error('删除导航项失败:', error);
        res.status(500).json({ error: '删除导航项失败' });
    }
});

// 移动分类顺序
app.post('/api/categories/:categoryName/move', async (req, res) => {
    try {
        const { categoryName } = req.params;
        const { direction } = req.body; // 'up' or 'down'

        const config = await readConfig();
        if (!config.categories) {
            return res.status(404).json({ error: '分类不存在' });
        }

        const index = config.categories.findIndex(cat => cat.name === categoryName);
        if (index === -1) {
            return res.status(404).json({ error: '分类不存在' });
        }

        // 检查是否可以移动
        if (direction === 'up' && index === 0) {
            return res.status(400).json({ error: '已经是第一个分类' });
        }
        if (direction === 'down' && index === config.categories.length - 1) {
            return res.status(400).json({ error: '已经是最后一个分类' });
        }

        // 交换位置
        if (direction === 'up') {
            [config.categories[index], config.categories[index - 1]] =
                [config.categories[index - 1], config.categories[index]];
        } else if (direction === 'down') {
            [config.categories[index], config.categories[index + 1]] =
                [config.categories[index + 1], config.categories[index]];
        }

        await writeConfig(config);
        res.json({ success: true });
    } catch (error) {
        console.error('移动分类失败:', error);
        res.status(500).json({ error: '移动分类失败' });
    }
});

// 移动导航项顺序
app.post('/api/categories/:categoryName/sites/:siteIndex/move', async (req, res) => {
    try {
        const { categoryName, siteIndex } = req.params;
        const { direction } = req.body; // 'up' or 'down'
        const index = parseInt(siteIndex);

        const config = await readConfig();
        const category = config.categories?.find(cat => cat.name === categoryName);

        if (!category || !category.sites) {
            return res.status(404).json({ error: '分类或导航项不存在' });
        }

        if (index < 0 || index >= category.sites.length) {
            return res.status(404).json({ error: '导航项不存在' });
        }

        // 检查是否可以移动
        if (direction === 'up' && index === 0) {
            return res.status(400).json({ error: '已经是第一个导航项' });
        }
        if (direction === 'down' && index === category.sites.length - 1) {
            return res.status(400).json({ error: '已经是最后一个导航项' });
        }

        // 交换位置
        if (direction === 'up') {
            [category.sites[index], category.sites[index - 1]] =
                [category.sites[index - 1], category.sites[index]];
        } else if (direction === 'down') {
            [category.sites[index], category.sites[index + 1]] =
                [category.sites[index + 1], category.sites[index]];
        }

        await writeConfig(config);
        res.json({ success: true });
    } catch (error) {
        console.error('移动导航项失败:', error);
        res.status(500).json({ error: '移动导航项失败' });
    }
});

// 下载图标API（单独使用）
app.post('/api/download-icon', async (req, res) => {
    try {
        const { iconUrl } = req.body;
        if (!iconUrl) {
            return res.status(400).json({ error: 'iconUrl不能为空' });
        }

        const localPath = await downloadIcon(iconUrl);
        res.json({ success: true, localPath });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// 健康检查
app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

// 启动服务器
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Backend server running on port ${PORT}`);
    console.log(`Config path: ${CONFIG_PATH}`);
    console.log(`Icons directory: ${ICONS_DIR}`);
});
