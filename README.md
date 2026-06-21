# 探索老挝AR - 本地预览指南 (macOS)

本文档将指导您如何在您的Mac电脑上成功启动项目的前后端服务，以预览一个功能完整的网站。

## 1. 环境要求

在开始之前，请确保您的电脑上已经安装了 **Node.js**。Node.js 是我们后端服务运行的基础，并且它会自带 `npm`（Node包管理器）。

- **如何检查是否安装?**
  打开您的“终端” (Terminal) 应用，输入以下命令并回车：
  ```bash
  node -v
  ```
  如果显示出版本号 (例如 `v18.18.0`)，则代表您已安装。如果没有，请访问 [Node.js官网](https://nodejs.org/) 下载并安装最新的LTS版本。

## 2. 首次设置 (仅需一次)

在第一次运行项目时，您需要为后端服务安装所需的依赖库。

1.  **打开终端**：启动“终端” (Terminal) 应用。
2.  **进入后端目录**：将以下命令复制并粘贴到终端中，然后按回车。这会导航到我们项目的后端文件夹。

    ```bash
    cd /Users/zhangyuxiang/Downloads/laos-ar-tour-deploy/backend
    ```

3.  **安装依赖**：接着，运行以下命令来安装所有必要的库。请耐心等待其完成。

    ```bash
    npm install
    ```

完成以上步骤后，您的环境就已经准备就绪了。

## 3. 启动预览服务

为了让网站的所有功能（包括AIGC）都能正常工作，我们需要同时启动**后端**和**前端**两个服务。这需要您**打开两个独立的终端窗口**。

--- 

#### **终端 1：启动后端服务**

1.  **打开一个新的终端窗口**。
2.  **复制并粘贴**以下整段命令到此终端中，然后按回车。此命令会先进入后端目录，然后启动服务。

    ```bash
    cd /Users/zhangyuxiang/Downloads/laos-ar-tour-deploy/backend && npm start
    ```

3.  当您看到 `Server listening at http://localhost:3000` 的输出时，代表后端服务已成功启动。请**不要关闭这个终端窗口**，让它保持运行。

--- 

#### **终端 2：启动前端服务**

1.  **打开第二个新的终端窗口**。
2.  **复制并粘贴**以下整段命令到这个新的终端中，然后按回车。此命令会先进入项目根目录，然后启动一个简单的Web服务器。

    ```bash
    cd /Users/zhangyuxiang/Downloads/laos-ar-tour-deploy && python3 -m http.server 8000
    ```
3.  当您看到 `Serving HTTP on ... port 8000 ...` 的输出时，代表前端服务也已成功启动。同样，请**不要关闭这个终端窗口**。

--- 

## 4. 访问和预览

现在，两个服务都已在后台运行。您可以打开您的Chrome、Safari或任何现代浏览器，访问以下地址进行预览：

[http://localhost:8000](http://localhost:8000)

## 5. 其他注意事项

- **API密钥配置 (重要)**: 
  为了让AIGC功能真正生效，您需要将您的API密钥配置到后端。最安全的方式是使用环境变量。
    1.  在启动后端服务的终端（终端1）中，您可以使用如下格式的命令来启动服务（将`YOUR_API_KEY`替换为您的真实密钥）：
        ```bash
        cd /Users/zhangyuxiang/Downloads/laos-ar-tour-deploy/backend
        SILICON_FLOW_API_KEY='YOUR_SILICON_FLOW_KEY' KELING_ACCESS_KEY='YOUR_KELING_ACCESS_KEY' KELING_SECRET_KEY='YOUR_KELING_SECRET_KEY' npm start
        ```
    2.  我们已经在 `backend/server.js` 的代码中预留了读取这些环境变量的逻辑。

- **如何停止服务?**
  当您想关闭本地预览时，只需分别回到那两个终端窗口，然后按下 `Control` + `C` 快捷键，即可终止正在运行的服务。

- **端口冲突**:
  如果您在启动时遇到 `address already in use` 的错误，说明 `8000` 或 `3000` 端口已被其他程序占用。您可以修改 `README.md` 文件中的命令，将端口号更换为其他未被占用的端口（例如 `8080`，`9000`等）。
