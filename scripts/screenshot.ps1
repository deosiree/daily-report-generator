# 截图脚本 - 可以绑定到快捷键
# 使用方法: 在任务计划程序中创建一个快捷方式，绑定此脚本

param(
    [string]$OutputDir = "$PSScriptRoot\..\screenshots"
)

# 确保输出目录存在
if (-not (Test-Path $OutputDir)) {
    New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
}

# 生成文件名
$timestamp = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"
$filename = "screenshot_$timestamp.png"
$filepath = Join-Path $OutputDir $filename

try {
    # 使用 .NET 方法截图
    Add-Type -AssemblyName System.Windows.Forms
    Add-Type -AssemblyName System.Drawing
    
    # 获取屏幕尺寸
    $bounds = [Windows.Forms.Screen]::PrimaryScreen.Bounds
    $width = $bounds.Width
    $height = $bounds.Height
    
    # 创建位图
    $bitmap = New-Object System.Drawing.Bitmap $width, $height
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    
    # 截图
    $graphics.CopyFromScreen(0, 0, 0, 0, $bitmap.Size)
    
    # 保存
    $bitmap.Save($filepath, [System.Drawing.Imaging.ImageFormat]::Png)
    
    # 清理
    $graphics.Dispose()
    $bitmap.Dispose()
    
    Write-Host "截图已保存: $filepath" -ForegroundColor Green
    
    # 可选: 显示通知
    [System.Windows.Forms.MessageBox]::Show("截图已保存到: $filepath", "截图成功", [System.Windows.Forms.MessageBoxButtons]::OK, [System.Windows.Forms.MessageBoxIcon]::Information)
} catch {
    Write-Host "截图失败: $_" -ForegroundColor Red
    exit 1
}















