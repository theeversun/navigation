# 导航站管理系统

## 功能特性

### 1. 导航项管理
- ✅ 在管理页面添加/编辑/删除导航项
- ✅ 分类管理（添加、删除分类）
- ✅ **排序功能**（调整分类和导航项顺序）
- ✅ 美观的现代化管理界面

### 2. 图标管理
- ✅ 支持指定图标URL地址
- ✅ 自动下载图标到本地服务器
- ✅ 后续使用本地路径访问图标
- ✅ 支持多种图标格式（PNG, JPG, SVG, ICO等）

## 项目结构

```
nav/
├── backend/                # 后端API服务
│   ├── server.js          # Express服务器
│   └── package.json       # 后端依赖
├── config/                 # 配置文件
│   ├── navigation.yaml    # 导航数据配置
│   └── nginx.conf         # Nginx配置
├── html/                   # 前端文件
│   ├── index.html         # 首页
│   ├── admin.html         # 管理后台
│   └── icons/             # 图标存储目录
├── Dockerfile             # Docker镜像构建文件
└── docker-compose.yml     # Docker Compose配置
```

## 部署说明

### 使用Docker Compose部署（推荐）

1. 构建并启动容器：
```bash
docker-compose up -d --build
```

2. 访问应用：
- 首页：http://localhost
- 管理后台：http://localhost/admin.html

3. 停止服务：
```bash
docker-compose down
```

### 使用Docker部署

1. 构建镜像：
```bash
docker build -t navigation-site .
```

2. 运行容器：
```bash
docker run -d \
  -p 80:80 \
  -v $(pwd)/config/navigation.yaml:/etc/webstack/config/navigation.yaml \
  -v $(pwd)/html/icons:/usr/share/nginx/html/icons \
  --name navigation-site \
  navigation-site
```

## 使用指南

### 访问管理后台

1. 在首页点击右上角的"⚙️ 管理后台"按钮
2. 或直接访问：http://localhost/admin.html

### 添加导航分类

1. 在管理后台点击"➕ 添加分类"
2. 输入分类名称
3. 点击"添加"按钮

### 添加导航项

1. 在相应分类下点击"➕ 添加导航项"
2. 填写导航项信息：
   - **名称**：导航项的显示名称（必填）
   - **URL**：导航项的链接地址（必填）
   - **图标URL**：图标的网络地址（可选，系统会自动下载到本地）
   - **本地图标路径**：如果不使用URL下载，可直接指定本地图标路径（可选）
3. 点击"添加"按钮

### 图标自动下载功能

当添加或编辑导航项时，如果填写了"图标URL"：
1. 系统会自动从指定URL下载图标
2. 图标会保存到本地 `/icons/` 目录
3. 导航项会自动使用本地图标路径
4. 支持的图标格式：PNG, JPG, SVG, ICO等

示例图标URL：
- `https://www.google.com/favicon.ico`
- `https://github.com/favicon.ico`
- `https://example.com/logo.png`

### 编辑导航项

1. 在导航项卡片上点击"✏️ 编辑"按钮
2. 修改相应信息
3. 点击"保存"按钮

### 删除导航项或分类

1. 点击相应的"🗑️ 删除"按钮
2. 确认删除操作

### 调整分类和导航项顺序

#### 调整分类顺序：
1. 在分类标题右侧会看到 ⬆️ 和 ⬇️ 按钮
2. 点击 ⬆️ 将该分类向上移动
3. 点击 ⬇️ 将该分类向下移动
4. 第一个分类没有 ⬆️ 按钮，最后一个分类没有 ⬇️ 按钮

#### 调整导航项顺序：
1. 在每个导航项卡片上会看到 ⬆️ 和 ⬇️ 按钮
2. 点击 ⬆️ 将该导航项向上移动
3. 点击 ⬇️ 将该导航项向下移动
4. 第一个导航项没有 ⬆️ 按钮，最后一个导航项没有 ⬇️ 按钮

## 技术架构

### 前端
- HTML5 + CSS3（现代化UI设计）
- 原生JavaScript（无需框架）
- Glassmorphism设计风格
- 响应式布局

### 后端
- Node.js + Express
- js-yaml（YAML配置文件处理）
- axios（图标下载）

### 部署
- Nginx（静态文件服务 + 反向代理）
- Docker（容器化部署）

## API接口说明

### 获取所有分类
```
GET /api/categories
```

### 添加分类
```
POST /api/categories
Content-Type: application/json

{
  "name": "分类名称"
}
```

### 删除分类
```
DELETE /api/categories/:categoryName
```

### 添加导航项
```
POST /api/categories/:categoryName/sites
Content-Type: application/json

{
  "name": "导航项名称",
  "url": "https://example.com",
  "iconUrl": "https://example.com/icon.png"  // 可选，系统会自动下载
}
```

### 更新导航项
```
PUT /api/categories/:categoryName/sites/:siteIndex
Content-Type: application/json

{
  "name": "导航项名称",
  "url": "https://example.com",
  "iconUrl": "https://example.com/icon.png"
}
```

### 删除导航项
```
DELETE /api/categories/:categoryName/sites/:siteIndex
```

### 移动分类顺序
```
POST /api/categories/:categoryName/move
Content-Type: application/json

{
  "direction": "up"  // 或 "down"
}
```

### 移动导航项顺序
```
POST /api/categories/:categoryName/sites/:siteIndex/move
Content-Type: application/json

{
  "direction": "up"  // 或 "down"
}
```

## 数据持久化

通过Docker volume挂载，以下数据会持久化保存：
- `/config/navigation.yaml`：导航配置数据
- `/html/icons/`：下载的图标文件

即使重启容器，数据也不会丢失。

## 注意事项

1. 图标URL必须是可公开访问的网络地址
2. 图标下载可能需要几秒钟时间，请耐心等待
3. 如果图标下载失败，会显示错误信息
4. 建议使用清晰度较高的图标（推荐64x64或更高分辨率）
5. 管理后台没有身份验证，请注意网络安全

## 故障排查

### 图标下载失败
- 检查图标URL是否可访问
- 确认图标URL是直接的图片链接
- 检查网络连接
- 查看后端日志：`docker logs navigation-site`

### API请求失败
- 确认容器正在运行：`docker ps`
- 检查nginx和后端服务状态
- 查看容器日志：`docker logs navigation-site`

### 配置未生效
- 确认配置文件已正确挂载
- 重启容器：`docker-compose restart`

## 版本更新

### v2.1 新功能
- ✨ 支持调整分类顺序（上移/下移）
- ✨ 支持调整导航项顺序（上移/下移）
- ✨ 优化用户体验

### v2.0 新功能
- ✨ 添加管理后台界面
- ✨ 支持在线添加/编辑/删除导航项
- ✨ 图标URL自动下载功能
- ✨ 现代化UI设计
- ✨ REST API支持

## 许可证

MIT License
