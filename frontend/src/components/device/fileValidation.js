export const defaultMaxFileBytes = 10 * 1024 * 1024
export function validateSelectedFiles(files, { accept = '', maxBytes = defaultMaxFileBytes, maxFiles = 1 } = {}) {
  if (!files.length) return
  if (files.length > maxFiles) throw new Error('Choose at most ' + maxFiles + ' file(s).')
  const types = accept.split(',').map(type => type.trim().toLowerCase()).filter(Boolean)
  for (const file of files) {
    if (!file.size || file.size > maxBytes) throw new Error('Choose a non-empty file no larger than ' + Math.round(maxBytes / 1024 / 1024) + ' MB.')
    if (!file.name || /[\\/\u0000-\u001f]/.test(file.name)) throw new Error('Invalid filename.')
    const mime = (file.type || '').toLowerCase(), name = file.name.toLowerCase()
    if (types.length && !types.some(type => type.startsWith('.') ? name.endsWith(type) : type.endsWith('/*') ? mime.startsWith(type.slice(0,-1)) : mime === type)) throw new Error('Choose a supported file type.')
  }
}
