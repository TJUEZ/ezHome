# Git仓库初始化和推送指南

本指南将帮助您将智能IoT控制应用项目推送到GitLab仓库。

## 📋 前置条件

1. **确保已安装Git**
   ```bash
   git --version
   ```
   如果未安装，请从 [Git官网](https://git-scm.com/) 下载安装。

2. **配置Git用户信息**（如果尚未配置）
   ```bash
   git config --global user.name "您的用户名"
   git config --global user.email "您的邮箱"
   ```

3. **确保有GitLab账号访问权限**
   - 确保您有权限访问目标仓库：`https://gitlab.eduxiji.net/T202510056996244/project2721707-303809`
   - 如果使用SSH，请确保已配置SSH密钥

## 🚀 快速推送步骤

### 方法一：初始化新仓库并推送

1. **在项目根目录初始化Git仓库**
   ```bash
   cd "C:\Users\12898\Desktop\stm32+uniapp+wearable"
   git init
   ```

2. **添加远程仓库**
   ```bash
   git remote add origin https://gitlab.eduxiji.net/T202510056996244/project2721707-303809.git
   ```

3. **添加所有文件到暂存区**
   ```bash
   git add .
   ```

4. **提交更改**
   ```bash
   git commit -m "初始提交：智能IoT控制应用项目"
   ```

5. **推送到远程仓库**
   ```bash
   git branch -M main
   git push -u origin main
   ```

### 方法二：克隆现有仓库并更新

如果远程仓库已存在内容，建议使用此方法：

1. **备份当前项目**
   ```bash
   # 将当前项目重命名为备份
   cd "C:\Users\12898\Desktop"
   ren "stm32+uniapp+wearable" "stm32+uniapp+wearable-backup"
   ```

2. **克隆远程仓库**
   ```bash
   git clone https://gitlab.eduxiji.net/T202510056996244/project2721707-303809.git "stm32+uniapp+wearable"
   cd "stm32+uniapp+wearable"
   ```

3. **复制项目文件**
   ```bash
   # 将备份文件夹中的内容复制到克隆的仓库中
   # 注意：不要覆盖.git文件夹
   xcopy "..\stm32+uniapp+wearable-backup\*" "." /E /H /Y /EXCLUDE:exclude.txt
   ```

4. **添加并提交更改**
   ```bash
   git add .
   git commit -m "更新项目：智能IoT控制应用完整版本"
   git push origin main
   ```

## 🔧 常用Git命令

### 基础操作
```bash
# 查看仓库状态
git status

# 查看提交历史
git log --oneline

# 查看远程仓库信息
git remote -v

# 拉取最新更改
git pull origin main
```

### 分支操作
```bash
# 创建并切换到新分支
git checkout -b feature/new-feature

# 切换分支
git checkout main

# 查看所有分支
git branch -a

# 合并分支
git merge feature/new-feature
```

### 文件操作
```bash
# 添加特定文件
git add filename.txt

# 添加所有修改的文件
git add -A

# 撤销文件修改
git checkout -- filename.txt

# 从暂存区移除文件
git reset HEAD filename.txt
```

## 🛠️ 推送前检查清单

- [ ] 确认所有敏感信息已从代码中移除
- [ ] 检查.gitignore文件是否正确配置
- [ ] 确认所有依赖项都在package.json中正确声明
- [ ] 运行测试确保代码正常工作
- [ ] 检查README.md文档是否完整
- [ ] 确认项目结构清晰合理

## 🔐 SSH密钥配置（推荐）

使用SSH可以避免每次推送时输入用户名和密码：

1. **生成SSH密钥**
   ```bash
   ssh-keygen -t rsa -b 4096 -C "your_email@example.com"
   ```

2. **添加SSH密钥到ssh-agent**
   ```bash
   eval "$(ssh-agent -s)"
   ssh-add ~/.ssh/id_rsa
   ```

3. **复制公钥到GitLab**
   ```bash
   cat ~/.ssh/id_rsa.pub
   ```
   将输出的内容添加到GitLab的SSH Keys设置中。

4. **使用SSH URL**
   ```bash
   git remote set-url origin git@gitlab.eduxiji.net:T202510056996244/project2721707-303809.git
   ```

## ❗ 常见问题解决

### 问题1：推送被拒绝
```bash
# 错误：Updates were rejected because the remote contains work
# 解决：先拉取远程更改
git pull origin main --allow-unrelated-histories
git push origin main
```

### 问题2：认证失败
```bash
# 如果使用HTTPS遇到认证问题
# 解决：使用个人访问令牌替代密码
# 或配置Git凭据管理器
git config --global credential.helper manager-core
```

### 问题3：文件过大
```bash
# 如果有大文件需要使用Git LFS
git lfs install
git lfs track "*.bin"
git lfs track "*.hex"
git add .gitattributes
```

### 问题4：中文文件名乱码
```bash
# 配置Git支持中文文件名
git config --global core.quotepath false
```

## 📝 提交信息规范

建议使用以下格式编写提交信息：

```
类型(范围): 简短描述

详细描述（可选）

相关问题编号（可选）
```

**类型示例：**
- `feat`: 新功能
- `fix`: 修复bug
- `docs`: 文档更新
- `style`: 代码格式调整
- `refactor`: 代码重构
- `test`: 测试相关
- `chore`: 构建过程或辅助工具的变动

**示例：**
```bash
git commit -m "feat(led-control): 添加LED硬件控制功能

- 实现OneNet平台API集成
- 添加实时状态同步
- 优化错误处理机制

Closes #123"
```

## 🎯 下一步建议

推送完成后，建议进行以下操作：

1. **在GitLab上设置项目描述和标签**
2. **配置CI/CD流水线**（如果需要）
3. **设置分支保护规则**
4. **邀请团队成员协作**
5. **创建Issues和Milestones**
6. **设置Webhooks**（如果需要）

## 📞 获取帮助

如果在推送过程中遇到问题：

1. 查看Git官方文档：https://git-scm.com/docs
2. 查看GitLab帮助文档：https://docs.gitlab.com/
3. 检查网络连接和防火墙设置
4. 联系项目管理员获取权限支持

---

**注意：** 推送前请确保已仔细检查代码，避免提交敏感信息如API密钥、密码等。