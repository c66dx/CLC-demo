param(
  [Parameter(Mandatory = $true)]
  [string]$Entrada,
  [Parameter(Mandatory = $true)]
  [string]$Salida
)

# Crea una version cuadrada del logo (con fondo transparente).
Add-Type -AssemblyName System.Drawing

$imagen = [System.Drawing.Image]::FromFile($Entrada)
$size = [Math]::Max($imagen.Width, $imagen.Height)

$bitmap = New-Object System.Drawing.Bitmap $size, $size
$grafico = [System.Drawing.Graphics]::FromImage($bitmap)
$grafico.Clear([System.Drawing.Color]::Transparent)

$offsetX = [Math]::Floor(($size - $imagen.Width) / 2)
$offsetY = [Math]::Floor(($size - $imagen.Height) / 2)
$grafico.DrawImage($imagen, $offsetX, $offsetY, $imagen.Width, $imagen.Height)

$bitmap.Save($Salida, [System.Drawing.Imaging.ImageFormat]::Png)

$grafico.Dispose()
$bitmap.Dispose()
$imagen.Dispose()
