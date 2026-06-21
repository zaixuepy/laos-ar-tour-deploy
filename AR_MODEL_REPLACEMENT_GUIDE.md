# AR 模型替换指南

本文档将指导您如何替换网站中现有的AR（增强现实）3D模型。

## 准备工作

在开始之前，请确保您拥有一个新的3D模型文件。为了在网页上获得最佳的性能和兼容性，我们强烈推荐使用 `.glb` 格式的模型。

- **什么是 .glb 文件？** `.glb` 是glTF（GL Transmission Format）格式的二进制版本，它将3D模型、材质、贴图等所有资源都打包在一个文件中，非常适合在网页上使用。
- **如何获取 .glb 模型？** 您可以从许多在线3D模型库（如Sketchfab, CGTrader等）下载，或使用Blender等3D建模软件将您自己的模型导出为`.glb`格式。

## 替换步骤

替换模型的过程非常简单，只需两步即可完成。

### 步骤 1：上传模型文件

1.  打开项目的 `assets` 文件夹。
2.  在 `assets` 文件夹中，您会找到一个名为 `models` 的子文件夹。
3.  将您准备好的 `.glb` 模型文件复制或移动到这个 `assets/models/` 文件夹中。

    例如，如果您有一个名为 `lao_house.glb` 的模型，那么它的路径应该是 `assets/models/lao_house.glb`。

### 步骤 2：修改HTML代码

1.  在代码编辑器中，打开项目根目录下的 `index.html` 文件。

2.  在文件中搜索或定位到 `ar-model-container` 这个 `div` 容器（大约在732行附近）。您会看到如下所示的代码块：

    ```html
    <model-viewer
        src="https://modelviewer.dev/shared-assets/models/Astronaut.glb"
        poster="./assets/images/laos-coffee.jpg"
        alt="Laos Xylophone - placeholder model"
        ar
        ar-modes="webxr scene-viewer quick-look"
        camera-controls
        shadow-intensity="1"
        autoplay
        style="width: 100%; height: 400px; border-radius: var(--radius-lg);">
        <!-- ... -->
    </model-viewer>
    ```

3.  您需要修改以下三个属性：

    - **`src`**: 这是最重要的属性，它指向3D模型文件的路径。请将其值修改为您在步骤1中上传的模型文件的路径。例如：`src="./assets/models/lao_house.glb"`。

    - **`poster`**: 这是在模型加载完成前显示的封面图片。您可以将其替换为一张能代表您新模型的图片路径。例如：`poster="./assets/images/your_new_poster.jpg"`。

    - **`alt`**: 这是模型的描述文字，主要用于可访问性（Accessibility）。请将其修改为您的新模型的名称。例如：`alt="A traditional Lao house"`。

4.  修改完成后，保存 `index.html` 文件。

### 示例

假设您已经将 `lao_house.glb` 和 `lao_house_poster.jpg` 放在了正确的位置，那么修改后的代码应该如下所示：

```html
<model-viewer
    src="./assets/models/lao_house.glb"
    poster="./assets/images/lao_house_poster.jpg"
    alt="老挝传统房屋模型"
    ar
    ar-modes="webxr scene-viewer quick-look"
    camera-controls
    shadow-intensity="1"
    autoplay
    style="width: 100%; height: 400px; border-radius: var(--radius-lg);">
    <!-- ... -->
</model-viewer>
```

## 完成

完成以上步骤后，刷新您的网站页面，您应该就能看到新的AR模型已经成功替换了旧的占位模型。
