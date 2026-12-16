export const categories = {
  pink: { label: 'Ipê rosa ou roxo em floração', points: 1, color: '#b64c72', background: '#e5a4b9' },
  yellow: { label: 'Ipê amarelo em floração', points: 2, color: '#b98b00', background: '#f1d66f' },
  white: { label: 'Ipê branco em floração', points: 3, color: '#d8d8d2', background: '#faf9f3' },
  gray: { label: 'Ipê sem floração', points: null, color: '#8c9089', background: '#bfc2bc' },
  green: { label: 'Colosso', points: 3, color: '#397348', background: '#82a985' },
}
export const cityCenter = [-19.584, -42.644]
export const maxPhotoBytes = 2 * 1024 * 1024

// Reencodar a imagem reduz seu tamanho e descarta metadados EXIF.
export async function preparePhoto(file) {
  if (!file || !file.type.startsWith('image/')) throw new Error('Selecione uma imagem.')
  if (file.size > 25 * 1024 * 1024) throw new Error('A imagem original deve ter até 25 MB.')
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const scale = Math.min(1, 1440 / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Não foi possível preparar a fotografia.')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    for (const quality of [0.85, 0.7, 0.5]) {
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality))
      if (blob && blob.size <= maxPhotoBytes) return blob
    }
    throw new Error('A imagem é muito grande. Escolha outra fotografia.')
  } finally { URL.revokeObjectURL(url) }
}
